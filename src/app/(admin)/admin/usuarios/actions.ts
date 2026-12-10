'use server';

import { revalidatePath } from 'next/cache';
import { requirePermission } from '@/lib/rbac/require-permission';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAudit } from '@/lib/audit/log-audit';
import { notificar } from '@/lib/db/queries/notificaciones';
import {
  activarUsuario,
  desactivarUsuario,
  cambiarRolUsuario,
  contarAdministradoresActivos,
  getPerfilById,
} from '@/lib/db/queries/perfiles';
import type { ActionResult } from '@/types';
import { esRolUsuario, ROL_LABEL } from '@/lib/rbac/roles';
import { motivoSchema } from '@/lib/validations/moderacion';

async function setBloqueoAuth(id: string, bloqueado: boolean) {
  const { error } = await createAdminClient().auth.admin.updateUserById(id, {
    ban_duration: bloqueado ? '876000h' : 'none',
  });
  if (error) console.error('Error al cambiar el bloqueo de acceso:', error);
  return !error;
}

export async function activarUsuarioAction(id: string): Promise<ActionResult> {
  const auth = await requirePermission('usuarios.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (auth.userId === id) return { success: false, error: 'No puedes modificar tu propia cuenta.' };

  const antes = await getPerfilById(id);
  if (!(await setBloqueoAuth(id, false))) {
    return { success: false, error: 'No se pudo restaurar el acceso.' };
  }
  await activarUsuario(id);
  await notificar({
    usuarioId: id,
    tipo: 'cuenta',
    titulo: 'Tu cuenta fue reactivada',
    mensaje: 'Ya puedes usar UNICAH Connect con normalidad.',
    url: '/dashboard',
  });
  await logAudit(auth.userId, 'ACTIVAR_USUARIO', 'perfiles', id, {
    antes: { activo: antes?.activo },
    despues: { activo: true },
  });
  revalidatePath('/admin/usuarios');
  return { success: true, data: undefined };
}

export async function desactivarUsuarioAction(id: string, motivo: unknown): Promise<ActionResult> {
  const auth = await requirePermission('usuarios.deactivate');
  if (!auth.ok) return { success: false, error: auth.error };
  if (auth.userId === id) return { success: false, error: 'No puedes desactivar tu propia cuenta.' };

  const parsedMotivo = motivoSchema.safeParse(motivo);
  if (!parsedMotivo.success) return { success: false, error: parsedMotivo.error.issues[0].message };

  const antes = await getPerfilById(id);
  await desactivarUsuario(id);
  if (!(await setBloqueoAuth(id, true))) {
    return { success: false, error: 'Cuenta suspendida, pero falló el bloqueo de inicio de sesión.' };
  }
  await logAudit(auth.userId, 'DESACTIVAR_USUARIO', 'perfiles', id, {
    entidad: antes ? `${antes.nombres} ${antes.apellidos}` : undefined,
    antes: { activo: antes?.activo },
    despues: { activo: false, motivo: parsedMotivo.data },
  });
  revalidatePath('/admin/usuarios');
  return { success: true, data: undefined };
}

export async function cambiarRolUsuarioAction(
  id: string,
  rol: string
): Promise<ActionResult> {
  const auth = await requirePermission('roles.edit');
  if (!auth.ok) return { success: false, error: auth.error };
  if (!esRolUsuario(rol)) return { success: false, error: 'Rol no válido.' };
  if (auth.userId === id) return { success: false, error: 'No puedes cambiar tu propio rol.' };

  const antes = await getPerfilById(id);
  if (!antes) return { success: false, error: 'Usuario no encontrado.' };
  if (antes.rol === 'admin' && rol !== 'admin' && (await contarAdministradoresActivos()) <= 1) {
    return { success: false, error: 'No se puede quitar el rol al último administrador.' };
  }

  try {
    await cambiarRolUsuario(id, rol);
  } catch (err) {
    console.error('Error al cambiar el rol:', err);
    return { success: false, error: 'No se pudo cambiar el rol.' };
  }
  await logAudit(auth.userId, 'CAMBIAR_ROL_USUARIO', 'perfiles', id, {
    antes: { rol: antes.rol },
    despues: { rol },
  });
  await notificar({
    usuarioId: id,
    tipo: 'cuenta',
    titulo: 'Tu rol fue actualizado',
    mensaje: `Ahora tienes el rol ${ROL_LABEL[rol]}.`,
    url: '/dashboard',
  });
  revalidatePath('/admin/usuarios');
  return { success: true, data: undefined };
}
