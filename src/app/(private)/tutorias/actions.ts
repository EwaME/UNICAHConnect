'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { notificar } from '@/lib/db/queries/notificaciones';
import {
  cambiarEstadoSolicitud,
  contarAsignaturasActivas,
  crearSolicitudTutoria,
  crearValoracion,
  esViolacionUnica,
  existeValoracion,
  getPerfilTutorPropio,
  getSolicitudById,
  getTutorPublico,
  guardarPerfilTutor,
  setTutorActivo,
  tieneSolicitudPendiente,
} from '@/lib/db/queries/tutorias';
import {
  accionSolicitudSchema,
  perfilTutorSchema,
  solicitudTutoriaSchema,
  valoracionSchema,
} from '@/lib/validations/tutorias';
import { evaluarTransicion, evaluarValoracion, parteEnSolicitud } from '@/lib/helpers/tutorias';
import type { AccionSolicitud } from '@/lib/helpers/tutorias';
import { logAudit } from '@/lib/audit/log-audit';
import type { ActionResult } from '@/types';

const URL_SOLICITUDES = '/tutorias/solicitudes';

function primerError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? 'Datos inválidos';
}

async function nombreDe(userId: string) {
  const perfil = await getPerfilById(userId);
  return perfil ? `${perfil.nombres} ${perfil.apellidos}`.trim() : 'Un usuario';
}

export async function guardarPerfilTutorAction(input: unknown): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = perfilTutorSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: primerError(parsed.error) };

  if ((await contarAsignaturasActivas(parsed.data.asignaturaIds)) !== parsed.data.asignaturaIds.length) {
    return { success: false, error: 'Alguna asignatura ya no está disponible en el catálogo' };
  }

  const antes = await getPerfilTutorPropio(user.id);

  try {
    await guardarPerfilTutor(user.id, parsed.data);
  } catch (err) {
    console.error('guardarPerfilTutorAction', err);
    return { success: false, error: 'No se pudo guardar el perfil de tutor' };
  }

  await logAudit(user.id, antes ? 'EDITAR_PERFIL_TUTOR' : 'CREAR_PERFIL_TUTOR', 'tutores', user.id, {
    entidad: 'Perfil de tutor',
    antes: antes && { modalidad: antes.modalidad, asignaturaIds: antes.asignaturas.map((a) => a.id) },
    despues: { modalidad: parsed.data.modalidad, asignaturaIds: parsed.data.asignaturaIds },
  });

  revalidatePath('/tutorias');
  revalidatePath(`/tutorias/${user.id}`);
  return { success: true, data: undefined };
}

export async function cambiarDisponibilidadTutorAction(activo: boolean): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };
  if (typeof activo !== 'boolean') return { success: false, error: 'Valor no válido' };

  const actualizado = await setTutorActivo(user.id, activo);
  if (!actualizado) return { success: false, error: 'Primero crea tu perfil de tutor' };

  await logAudit(user.id, activo ? 'ACTIVAR_PERFIL_TUTOR' : 'DESACTIVAR_PERFIL_TUTOR', 'tutores', user.id, {
    entidad: 'Perfil de tutor',
    antes: { activo: !activo },
    despues: { activo },
  });

  revalidatePath('/tutorias');
  revalidatePath(`/tutorias/${user.id}`);
  return { success: true, data: undefined };
}

export async function solicitarTutoriaAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = solicitudTutoriaSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: primerError(parsed.error) };
  const datos = parsed.data;

  if (datos.tutorId === user.id) return { success: false, error: 'No puedes solicitarte una tutoría a ti mismo' };

  const tutor = await getTutorPublico(datos.tutorId);
  if (!tutor || !tutor.activo) return { success: false, error: 'Este tutor no está disponible' };

  const asignatura = tutor.asignaturas.find((a) => a.id === datos.asignaturaId);
  if (!asignatura) return { success: false, error: 'El tutor no ofrece esa asignatura' };

  if (await tieneSolicitudPendiente(user.id, tutor.id)) {
    return { success: false, error: 'Ya tienes una solicitud pendiente con este tutor' };
  }

  let solicitud;
  try {
    solicitud = await crearSolicitudTutoria({
      estudianteId: user.id,
      tutorId: tutor.id,
      asignaturaId: asignatura.id,
      fechaPropuesta: datos.fechaPropuesta,
      lugar: datos.lugar,
      nota: datos.nota || null,
    });
  } catch (err) {
    if (esViolacionUnica(err)) return { success: false, error: 'Ya tienes una solicitud pendiente con este tutor' };
    console.error('solicitarTutoriaAction', err);
    return { success: false, error: 'No se pudo enviar la solicitud' };
  }

  await notificar({
    usuarioId: tutor.id,
    tipo: 'tutoria',
    titulo: 'Nueva solicitud de tutoría',
    mensaje: `${await nombreDe(user.id)} te pidió una tutoría de ${asignatura.nombre}.`,
    url: URL_SOLICITUDES,
  });

  await logAudit(user.id, 'CREAR_SOLICITUD_TUTORIA', 'solicitudes_tutoria', solicitud.id, {
    entidad: asignatura.nombre,
    despues: { tutorId: tutor.id, asignaturaId: asignatura.id, fechaPropuesta: solicitud.fechaPropuesta, estado: solicitud.estado },
  });

  revalidatePath(URL_SOLICITUDES);
  return { success: true, data: { id: solicitud.id } };
}

const AVISO_ESTUDIANTE: Record<Exclude<AccionSolicitud, 'cancelar'>, string> = {
  aceptar: 'aceptó',
  rechazar: 'rechazó',
  completar: 'marcó como completada',
};

export async function responderSolicitudAction(input: unknown): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = accionSolicitudSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: primerError(parsed.error) };
  const { solicitudId, accion } = parsed.data;
  const motivo = parsed.data.motivo || null;

  const solicitud = await getSolicitudById(solicitudId);
  const parte = solicitud ? parteEnSolicitud(solicitud, user.id) : null;
  if (!solicitud || !parte) return { success: false, error: 'Solicitud no encontrada' };

  const transicion = evaluarTransicion(solicitud.estado, accion, parte);
  if (!transicion.ok) return { success: false, error: transicion.error };

  const actualizada = await cambiarEstadoSolicitud(solicitud.id, solicitud.estado, transicion.hacia, motivo);
  if (!actualizada) return { success: false, error: 'La solicitud cambió mientras tanto. Recarga la página.' };

  const nombre = await nombreDe(user.id);
  const destinatario = parte === 'tutor' ? solicitud.estudianteId : solicitud.tutorId;
  const verbo = accion === 'cancelar' ? 'canceló' : AVISO_ESTUDIANTE[accion];
  await notificar({
    usuarioId: destinatario,
    tipo: 'tutoria',
    titulo: `Tutoría ${transicion.hacia}`,
    mensaje: `${nombre} ${verbo} la tutoría de ${solicitud.asignatura}.${motivo ? ` Motivo: ${motivo}` : ''}${
      accion === 'completar' ? ' Ya puedes valorarla.' : ''
    }`,
    url: URL_SOLICITUDES,
  });

  await logAudit(user.id, `${accion.toUpperCase()}_SOLICITUD_TUTORIA`, 'solicitudes_tutoria', solicitud.id, {
    entidad: solicitud.asignatura,
    antes: { estado: solicitud.estado },
    despues: { estado: actualizada.estado, ...(motivo && { motivo }) },
  });

  revalidatePath(URL_SOLICITUDES);
  return { success: true, data: undefined };
}

export async function valorarTutoriaAction(input: unknown): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  const parsed = valoracionSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: primerError(parsed.error) };
  const { solicitudId, puntuacion } = parsed.data;
  const comentario = parsed.data.comentario || null;

  const solicitud = await getSolicitudById(solicitudId);
  const parte = solicitud ? parteEnSolicitud(solicitud, user.id) : null;
  if (!solicitud || !parte) return { success: false, error: 'Solicitud no encontrada' };

  const permitido = evaluarValoracion({
    estado: solicitud.estado,
    parte,
    yaValorada: await existeValoracion(solicitud.id),
  });
  if (!permitido.ok) return { success: false, error: permitido.error };

  let valoracion;
  try {
    valoracion = await crearValoracion({
      solicitudId: solicitud.id,
      tutorId: solicitud.tutorId,
      estudianteId: user.id,
      puntuacion,
      comentario,
    });
  } catch (err) {
    if (esViolacionUnica(err)) return { success: false, error: 'Ya valoraste esta tutoría' };
    console.error('valorarTutoriaAction', err);
    return { success: false, error: 'No se pudo guardar la valoración' };
  }

  await notificar({
    usuarioId: solicitud.tutorId,
    tipo: 'tutoria',
    titulo: 'Recibiste una valoración',
    mensaje: `Tu tutoría de ${solicitud.asignatura} recibió ${puntuacion} de 5 estrellas.`,
    url: `/tutorias/${solicitud.tutorId}`,
  });

  await logAudit(user.id, 'CREAR_VALORACION_TUTORIA', 'valoraciones_tutoria', valoracion.id, {
    entidad: solicitud.asignatura,
    despues: { solicitudId: solicitud.id, puntuacion },
  });

  revalidatePath(URL_SOLICITUDES);
  revalidatePath(`/tutorias/${solicitud.tutorId}`);
  revalidatePath('/tutorias');
  return { success: true, data: undefined };
}
