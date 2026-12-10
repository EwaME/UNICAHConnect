'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import { isUniqueViolation } from '@/lib/helpers/db-errors';
import { actualizarCampus, crearCampus, getCampusById } from '@/lib/db/queries/catalogos';
import { campusSchema, catalogoIdSchema } from '@/lib/validations/catalogos';
import type { ActionResult } from '@/types';

const DUPLICADO = 'Ya existe un campus con ese nombre.';

// El selector de campus vive en el layout privado: cualquier cambio del catalogo lo afecta.
function revalidarCampus() {
  revalidatePath('/admin/campus');
  revalidatePath('/', 'layout');
}

export async function crearCampusAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const auth = await requirePermission('campus.create');
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = campusSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  try {
    const nuevo = await crearCampus({ nombre: parsed.data.nombre, ciudad: parsed.data.ciudad || null });
    await logAudit(auth.userId, 'CREAR_CAMPUS', 'campus', nuevo.id, {
      entidad: nuevo.nombre,
      despues: { nombre: nuevo.nombre, ciudad: nuevo.ciudad },
    });
    revalidarCampus();
    return { success: true, data: { id: nuevo.id } };
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: DUPLICADO };
    console.error('crearCampusAction:', err);
    return { success: false, error: 'No se pudo crear el campus.' };
  }
}

export async function editarCampusAction(id: string, input: unknown): Promise<ActionResult> {
  const auth = await requirePermission('campus.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!catalogoIdSchema.safeParse(id).success) return { success: false, error: 'Campus no válido.' };

  const parsed = campusSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  const antes = await getCampusById(id);
  if (!antes) return { success: false, error: 'Campus no encontrado.' };

  try {
    const despues = { nombre: parsed.data.nombre, ciudad: parsed.data.ciudad || null };
    await actualizarCampus(id, despues);
    await logAudit(auth.userId, 'EDITAR_CAMPUS', 'campus', id, {
      entidad: despues.nombre,
      antes: { nombre: antes.nombre, ciudad: antes.ciudad },
      despues,
    });
    revalidarCampus();
    return { success: true, data: undefined };
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: DUPLICADO };
    console.error('editarCampusAction:', err);
    return { success: false, error: 'No se pudo editar el campus.' };
  }
}

async function cambiarEstadoCampus(id: string, activo: boolean): Promise<ActionResult> {
  const auth = await requirePermission(activo ? 'campus.edit' : 'campus.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!catalogoIdSchema.safeParse(id).success) return { success: false, error: 'Campus no válido.' };

  const antes = await getCampusById(id);
  if (!antes) return { success: false, error: 'Campus no encontrado.' };

  await actualizarCampus(id, { activo });
  await logAudit(auth.userId, activo ? 'ACTIVAR_CAMPUS' : 'DESACTIVAR_CAMPUS', 'campus', id, {
    entidad: antes.nombre,
    antes: { activo: antes.activo },
    despues: { activo },
  });
  revalidarCampus();
  return { success: true, data: undefined };
}

export async function desactivarCampusAction(id: string): Promise<ActionResult> {
  return cambiarEstadoCampus(id, false);
}

export async function activarCampusAction(id: string): Promise<ActionResult> {
  return cambiarEstadoCampus(id, true);
}
