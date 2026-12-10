'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import { isUniqueViolation } from '@/lib/helpers/db-errors';
import {
  actualizarAsignatura,
  crearAsignatura,
  getAsignaturaById,
  getCarrerasByIds,
} from '@/lib/db/queries/catalogos';
import { asignaturaSchema, catalogoIdSchema, type AsignaturaInput } from '@/lib/validations/catalogos';
import type { ActionResult } from '@/types';

const DUPLICADO = 'Ya existe una asignatura con ese código.';

function normalizar(data: AsignaturaInput) {
  return {
    datos: { codigo: data.codigo.toUpperCase(), nombre: data.nombre, esComun: data.esComun },
    carreraIds: data.esComun ? [] : [...new Set(data.carreraIds)],
  };
}

/** Solo se asignan carreras activas; se permite conservar las actuales aunque ya esten inactivas. */
async function validarCarreras(carreraIds: string[], actuales: string[] = []) {
  const encontradas = await getCarrerasByIds(carreraIds);
  const validas = new Set(encontradas.filter((c) => c.activo || actuales.includes(c.id)).map((c) => c.id));
  if (carreraIds.some((id) => !validas.has(id))) return 'Alguna carrera seleccionada no existe o está inactiva.';
  return null;
}

export async function crearAsignaturaAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await requirePermission('asignaturas.create');
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = asignaturaSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  const { datos, carreraIds } = normalizar(parsed.data);
  const errorCarrera = await validarCarreras(carreraIds);
  if (errorCarrera) return { success: false, error: errorCarrera };

  try {
    const nueva = await crearAsignatura(datos, carreraIds);
    await logAudit(auth.userId, 'CREAR_ASIGNATURA', 'asignaturas', nueva.id, {
      entidad: `${nueva.codigo} ${nueva.nombre}`,
      despues: { ...datos, carreraIds },
    });
    revalidatePath('/admin/asignaturas');
    return { success: true, data: { id: nueva.id } };
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: DUPLICADO };
    console.error('crearAsignaturaAction:', err);
    return { success: false, error: 'No se pudo crear la asignatura.' };
  }
}

export async function editarAsignaturaAction(id: string, input: unknown): Promise<ActionResult> {
  const auth = await requirePermission('asignaturas.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!catalogoIdSchema.safeParse(id).success) return { success: false, error: 'Asignatura no válida.' };

  const parsed = asignaturaSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  const antes = await getAsignaturaById(id);
  if (!antes) return { success: false, error: 'Asignatura no encontrada.' };

  const { datos, carreraIds } = normalizar(parsed.data);
  const errorCarrera = await validarCarreras(carreraIds, antes.carreraIds);
  if (errorCarrera) return { success: false, error: errorCarrera };

  try {
    await actualizarAsignatura(id, datos, carreraIds);
    await logAudit(auth.userId, 'EDITAR_ASIGNATURA', 'asignaturas', id, {
      entidad: `${datos.codigo} ${datos.nombre}`,
      antes: { codigo: antes.codigo, nombre: antes.nombre, esComun: antes.esComun, carreraIds: antes.carreraIds },
      despues: { ...datos, carreraIds },
    });
    revalidatePath('/admin/asignaturas');
    return { success: true, data: undefined };
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: DUPLICADO };
    console.error('editarAsignaturaAction:', err);
    return { success: false, error: 'No se pudo editar la asignatura.' };
  }
}

async function cambiarEstadoAsignatura(id: string, activo: boolean): Promise<ActionResult> {
  const auth = await requirePermission(activo ? 'asignaturas.edit' : 'asignaturas.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!catalogoIdSchema.safeParse(id).success) return { success: false, error: 'Asignatura no válida.' };

  const antes = await getAsignaturaById(id);
  if (!antes) return { success: false, error: 'Asignatura no encontrada.' };

  await actualizarAsignatura(id, { activo });
  await logAudit(auth.userId, activo ? 'ACTIVAR_ASIGNATURA' : 'DESACTIVAR_ASIGNATURA', 'asignaturas', id, {
    entidad: `${antes.codigo} ${antes.nombre}`,
    antes: { activo: antes.activo },
    despues: { activo },
  });
  revalidatePath('/admin/asignaturas');
  return { success: true, data: undefined };
}

export async function desactivarAsignaturaAction(id: string): Promise<ActionResult> {
  return cambiarEstadoAsignatura(id, false);
}

export async function activarAsignaturaAction(id: string): Promise<ActionResult> {
  return cambiarEstadoAsignatura(id, true);
}
