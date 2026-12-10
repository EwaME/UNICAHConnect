'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import { activarRecurso, desactivarRecurso } from '@/lib/db/queries/resources';
import { idSchema } from '@/lib/validations/moderacion';
import type { ActionResult } from '@/types';

async function cambiarEstado(id: string, activo: boolean): Promise<ActionResult> {
  const auth = await requirePermission(activo ? 'recursos.edit' : 'recursos.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!idSchema.safeParse(id).success) return { success: false, error: 'Recurso no válido.' };

  const recurso = activo ? await activarRecurso(id) : await desactivarRecurso(id);
  if (!recurso) return { success: false, error: 'Recurso no encontrado.' };

  await logAudit(auth.userId, activo ? 'ACTIVAR_RECURSO' : 'DESACTIVAR_RECURSO', 'resources', id, {
    entidad: recurso.title,
    antes: { activo: !activo },
    despues: { activo },
  });
  revalidatePath('/admin/recursos');
  revalidatePath('/recursos');
  revalidatePath(`/recursos/${id}`);
  return { success: true, data: undefined };
}

export async function desactivarRecursoAdminAction(id: string): Promise<ActionResult> {
  return cambiarEstado(id, false);
}

export async function activarRecursoAdminAction(id: string): Promise<ActionResult> {
  return cambiarEstado(id, true);
}
