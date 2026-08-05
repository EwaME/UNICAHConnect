'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { logAudit } from '@/lib/audit/log-audit';
import {
  activarUsuario,
  desactivarUsuario,
  cambiarRolUsuario,
  getPerfilById,
} from '@/lib/db/queries/perfiles';
import type { ActionResult } from '@/types';
import type { RolUsuario } from '@/lib/db/schema';

export async function activarUsuarioAction(id: string): Promise<ActionResult> {
  const auth = await requirePermission('usuarios.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (auth.userId === id) return { success: false, error: 'No puedes modificar tu propia cuenta.' };

  const antes = await getPerfilById(id);
  await activarUsuario(id);
  await logAudit(auth.userId, 'ACTIVAR_USUARIO', 'perfiles', id, {
    antes: { activo: antes?.activo },
    despues: { activo: true },
  });
  revalidatePath('/admin/usuarios');
  return { success: true, data: undefined };
}

export async function desactivarUsuarioAction(id: string): Promise<ActionResult> {
  const auth = await requirePermission('usuarios.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (auth.userId === id) return { success: false, error: 'No puedes desactivar tu propia cuenta.' };

  const antes = await getPerfilById(id);
  await desactivarUsuario(id);
  await logAudit(auth.userId, 'DESACTIVAR_USUARIO', 'perfiles', id, {
    antes: { activo: antes?.activo },
    despues: { activo: false },
  });
  revalidatePath('/admin/usuarios');
  return { success: true, data: undefined };
}

export async function cambiarRolUsuarioAction(
  id: string,
  rol: RolUsuario
): Promise<ActionResult> {
  const auth = await requirePermission('usuarios.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (auth.userId === id) return { success: false, error: 'No puedes cambiar tu propio rol.' };

  const antes = await getPerfilById(id);
  await cambiarRolUsuario(id, rol);
  await logAudit(auth.userId, 'CAMBIAR_ROL_USUARIO', 'perfiles', id, {
    antes: { rol: antes?.rol },
    despues: { rol },
  });
  revalidatePath('/admin/usuarios');
  return { success: true, data: undefined };
}
