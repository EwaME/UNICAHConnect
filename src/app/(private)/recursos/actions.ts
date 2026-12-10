'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { requirePermission } from '@/lib/rbac/require-permission';
import {
  createResource,
  updateResource,
  desactivarRecurso,
  getResourceById,
  existeRecursoConArchivo,
  incrementDownloadCount as incrementDownloadCountQuery,
} from '@/lib/db/queries/resources';
import { getAsignaturaById, getCampusById, getCarreraById } from '@/lib/db/queries/catalogos';
import {
  recursoArchivoSchema,
  recursoDatosSchema,
  recursoEnlaceSchema,
  type RecursoDatosInput,
} from '@/lib/validations/recursos';
import { solicitudSubidaSchema } from '@/lib/validations/archivos';
import { formatoPorMime } from '@/lib/helpers/formato-recurso';
import { parsearEnlaceVideo } from '@/lib/helpers/enlace-video';
import {
  crearSubidaFirmada,
  verificarArchivoSubido,
  eliminarArchivoSubido,
  subidaVideosHabilitada,
  type SubidaFirmada,
} from '@/lib/supabase/signed-upload';
import { logAudit } from '@/lib/audit/log-audit';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import type { EstadoModeracion } from '@/lib/db/schema';
import type { ActionResult } from '@/types';

const MENSAJE_VIDEOS_DESHABILITADOS =
  'La subida de videos no está habilitada. Comparte un enlace de YouTube o Google Drive.';

type Clasificacion = { campusId: string | null; carreraId: string | null; asignaturaId: string | null };

function datosRecurso(data: RecursoDatosInput) {
  return {
    title: data.title,
    description: data.description || null,
    categoryId: data.categoryId || null,
    campusId: data.campusId || null,
    carreraId: data.carreraId || null,
    asignaturaId: data.asignaturaId || null,
  };
}

/**
 * Solo se clasifica con catalogos activos y coherentes (la asignatura debe ser comun o
 * de la carrera elegida). Al editar se permite conservar los valores actuales aunque se
 * hayan desactivado despues.
 */
async function validarClasificacion(nueva: Clasificacion, actual?: Clasificacion): Promise<string | null> {
  const conserva = (campo: keyof Clasificacion) => actual && nueva[campo] === actual[campo];

  if (nueva.campusId && !conserva('campusId')) {
    const campus = await getCampusById(nueva.campusId);
    if (!campus?.activo) return 'El campus seleccionado no está disponible.';
  }
  if (nueva.carreraId && !conserva('carreraId')) {
    const carrera = await getCarreraById(nueva.carreraId);
    if (!carrera?.activo) return 'La carrera seleccionada no está disponible.';
  }
  if (!nueva.asignaturaId) return null;

  const asignatura = await getAsignaturaById(nueva.asignaturaId);
  if (!asignatura || (!asignatura.activo && !conserva('asignaturaId'))) {
    return 'La asignatura seleccionada no está disponible.';
  }
  if (nueva.carreraId && !asignatura.esComun && !asignatura.carreraIds.includes(nueva.carreraId)) {
    return 'La asignatura seleccionada no pertenece a esa carrera.';
  }
  return null;
}

function revalidarRecursos(id?: string) {
  revalidatePath('/recursos');
  revalidatePath('/buscar');
  if (id) revalidatePath(`/recursos/${id}`);
}

/** Paso 1 de la subida: valida lo que declara el cliente y devuelve un token de un solo path. */
export async function solicitarSubidaRecursoAction(input: unknown): Promise<ActionResult<SubidaFirmada>> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = solicitudSubidaSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Archivo no válido' };
  }
  if (parsed.data.destino === 'video' && !subidaVideosHabilitada()) {
    return { success: false, error: MENSAJE_VIDEOS_DESHABILITADOS };
  }

  const firmada = await crearSubidaFirmada(user.id, parsed.data.destino, parsed.data.nombre);
  if (!firmada.ok) return { success: false, error: firmada.error };
  return { success: true, data: firmada.data };
}

/** Paso 2: el archivo ya esta en Storage; se verifica alli antes de registrar el recurso. */
export async function subirRecursoAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = recursoArchivoSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }
  const { destino, path } = parsed.data;
  if (destino === 'video' && !subidaVideosHabilitada()) {
    return { success: false, error: MENSAJE_VIDEOS_DESHABILITADOS };
  }

  const datos = datosRecurso(parsed.data);
  const errorClasificacion = await validarClasificacion(datos);
  if (errorClasificacion) return { success: false, error: errorClasificacion };

  const archivo = await verificarArchivoSubido(user.id, destino, path);
  if (!archivo.ok) return { success: false, error: archivo.error };
  if (await existeRecursoConArchivo(archivo.data.path)) {
    return { success: false, error: 'Este archivo ya fue registrado.' };
  }

  let recurso;
  try {
    recurso = await createResource({
      ...datos,
      tipo: 'archivo',
      formato: formatoPorMime(archivo.data.contentType),
      fileUrl: archivo.data.publicUrl,
      filePath: archivo.data.path,
      fileType: archivo.data.contentType,
      fileSize: archivo.data.size,
      declaracionAutoria: true,
      autoriaAceptadaAt: new Date(),
      uploadedBy: user.id,
      estadoModeracion: await estadoInicial(user.id),
    });
  } catch (err) {
    console.error('subirRecursoAction: error al registrar el recurso', err);
    await eliminarArchivoSubido(destino, path);
    return { success: false, error: 'No se pudo registrar el recurso. Intenta de nuevo.' };
  }

  await logAudit(user.id, 'SUBIR_RECURSO', 'resources', recurso.id, {
    entidad: recurso.title,
    despues: { ...datos, formato: recurso.formato, fileSize: recurso.fileSize, declaracionAutoria: true },
  });

  revalidarRecursos();
  return { success: true, data: { id: recurso.id } };
}

/** Video por enlace de YouTube o Google Drive (RF-09/RF-13): no pasa por Storage. */
export async function crearRecursoEnlaceAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = recursoEnlaceSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }
  const enlace = parsearEnlaceVideo(parsed.data.enlaceUrl);
  if (!enlace) return { success: false, error: 'Usa un enlace https de YouTube o de Google Drive.' };

  const datos = datosRecurso(parsed.data);
  const errorClasificacion = await validarClasificacion(datos);
  if (errorClasificacion) return { success: false, error: errorClasificacion };

  const recurso = await createResource({
    ...datos,
    tipo: 'enlace',
    formato: 'video',
    enlaceUrl: enlace.url,
    enlaceProveedor: enlace.proveedor,
    declaracionAutoria: true,
    autoriaAceptadaAt: new Date(),
    uploadedBy: user.id,
    estadoModeracion: await estadoInicial(user.id),
  });

  await logAudit(user.id, 'CREAR_RECURSO_ENLACE', 'resources', recurso.id, {
    entidad: recurso.title,
    despues: { ...datos, enlaceUrl: enlace.url, proveedor: enlace.proveedor, declaracionAutoria: true },
  });

  revalidarRecursos();
  return { success: true, data: { id: recurso.id } };
}

/** RF-11: lo que sube un moderador se publica directo; el resto espera revisión. */
async function estadoInicial(userId: string): Promise<EstadoModeracion> {
  return can(await getUserPermissions(userId), 'moderacion.edit') ? 'aprobado' : 'pendiente';
}

async function assertPuedeModificar(recursoId: string, userId: string, slugAdmin: string) {
  const recurso = await getResourceById(recursoId);
  if (!recurso) return { ok: false as const, error: 'Recurso no encontrado' };

  if (recurso.uploadedBy === userId) return { ok: true as const, recurso };

  const auth = await requirePermission(slugAdmin);
  if (!auth.ok) return { ok: false as const, error: 'No tienes permiso para modificar este recurso' };

  return { ok: true as const, recurso };
}

export async function editarRecursoAction(id: string, input: unknown): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const check = await assertPuedeModificar(id, user.id, 'recursos.edit');
  if (!check.ok) return { success: false, error: check.error };

  const parsed = recursoDatosSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  }

  const datos = datosRecurso(parsed.data);
  const { recurso } = check;
  const errorClasificacion = await validarClasificacion(datos, {
    campusId: recurso.campusId,
    carreraId: recurso.carreraId,
    asignaturaId: recurso.asignaturaId,
  });
  if (errorClasificacion) return { success: false, error: errorClasificacion };

  await updateResource(id, datos);

  await logAudit(user.id, 'EDITAR_RECURSO', 'resources', id, {
    entidad: datos.title,
    antes: {
      title: recurso.title,
      categoryId: recurso.categoryId,
      campusId: recurso.campusId,
      carreraId: recurso.carreraId,
      asignaturaId: recurso.asignaturaId,
    },
    despues: datos,
  });

  revalidarRecursos(id);
  return { success: true, data: undefined };
}

export async function desactivarRecursoAction(id: string): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const check = await assertPuedeModificar(id, user.id, 'recursos.deactivate');
  if (!check.ok) return { success: false, error: check.error };

  await desactivarRecurso(id);

  await logAudit(user.id, 'DESACTIVAR_RECURSO', 'resources', id, {
    entidad: check.recurso.title,
    antes: { activo: true },
    despues: { activo: false },
  });

  revalidarRecursos(id);
  return { success: true, data: undefined };
}

/** Descarga de un archivo o apertura de un enlace; ambas cuentan como uso del recurso. */
export async function incrementarDescargaAction(id: string): Promise<ActionResult<{ url: string }>> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const recurso = await getResourceById(id);
  if (!recurso || !recurso.activo) return { success: false, error: 'Recurso no disponible' };
  if (
    recurso.estadoModeracion !== 'aprobado' &&
    recurso.uploadedBy !== user.id &&
    !can(await getUserPermissions(user.id), 'moderacion.view')
  ) {
    return { success: false, error: 'Recurso no disponible' };
  }

  const url = recurso.tipo === 'enlace' ? recurso.enlaceUrl : recurso.fileUrl;
  if (!url) return { success: false, error: 'Recurso no disponible' };

  await incrementDownloadCountQuery(id);
  return { success: true, data: { url } };
}
