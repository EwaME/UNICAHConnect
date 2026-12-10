'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import { isUniqueViolation } from '@/lib/helpers/db-errors';
import { actualizarCarrera, crearCarrera, getCarreraById } from '@/lib/db/queries/catalogos';
import { carreraSchema, catalogoIdSchema, type CarreraInput } from '@/lib/validations/catalogos';
import type { ActionResult } from '@/types';

const DUPLICADO = 'Ya existe una carrera con ese nombre o código.';

function normalizar(data: CarreraInput) {
  return { nombre: data.nombre, codigo: data.codigo ? data.codigo.toUpperCase() : null };
}

// Las asignaturas muestran el nombre de su carrera.
function revalidarCarreras() {
  revalidatePath('/admin/carreras');
  revalidatePath('/admin/asignaturas');
}

export async function crearCarreraAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await requirePermission('carreras.create');
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = carreraSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  try {
    const nueva = await crearCarrera(normalizar(parsed.data));
    await logAudit(auth.userId, 'CREAR_CARRERA', 'carreras', nueva.id, {
      entidad: nueva.nombre,
      despues: { nombre: nueva.nombre, codigo: nueva.codigo },
    });
    revalidarCarreras();
    return { success: true, data: { id: nueva.id } };
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: DUPLICADO };
    console.error('crearCarreraAction:', err);
    return { success: false, error: 'No se pudo crear la carrera.' };
  }
}

export async function editarCarreraAction(id: string, input: unknown): Promise<ActionResult> {
  const auth = await requirePermission('carreras.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!catalogoIdSchema.safeParse(id).success) return { success: false, error: 'Carrera no válida.' };

  const parsed = carreraSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  const antes = await getCarreraById(id);
  if (!antes) return { success: false, error: 'Carrera no encontrada.' };

  try {
    const despues = normalizar(parsed.data);
    await actualizarCarrera(id, despues);
    await logAudit(auth.userId, 'EDITAR_CARRERA', 'carreras', id, {
      entidad: despues.nombre,
      antes: { nombre: antes.nombre, codigo: antes.codigo },
      despues,
    });
    revalidarCarreras();
    return { success: true, data: undefined };
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: DUPLICADO };
    console.error('editarCarreraAction:', err);
    return { success: false, error: 'No se pudo editar la carrera.' };
  }
}

async function cambiarEstadoCarrera(id: string, activo: boolean): Promise<ActionResult> {
  const auth = await requirePermission(activo ? 'carreras.edit' : 'carreras.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!catalogoIdSchema.safeParse(id).success) return { success: false, error: 'Carrera no válida.' };

  const antes = await getCarreraById(id);
  if (!antes) return { success: false, error: 'Carrera no encontrada.' };

  await actualizarCarrera(id, { activo });
  await logAudit(auth.userId, activo ? 'ACTIVAR_CARRERA' : 'DESACTIVAR_CARRERA', 'carreras', id, {
    entidad: antes.nombre,
    antes: { activo: antes.activo },
    despues: { activo },
  });
  revalidarCarreras();
  return { success: true, data: undefined };
}

export async function desactivarCarreraAction(id: string): Promise<ActionResult> {
  return cambiarEstadoCarrera(id, false);
}

export async function activarCarreraAction(id: string): Promise<ActionResult> {
  return cambiarEstadoCarrera(id, true);
}
