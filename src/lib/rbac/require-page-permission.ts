import 'server-only';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { getUserPermissions, can } from './get-user-permissions';

/**
 * Guard para Server Components (page.tsx del panel admin).
 * Redirige a /login si no hay sesion, o a /admin/sin-acceso si falta el permiso.
 * Devuelve el set completo de permisos del usuario para pasarlo al client component
 * (gating de botones de accion dentro de la pagina).
 */
export async function requirePagePermission(slug: string) {
  const { user, suspendido } = await getSessionUser();

  if (!user) redirect('/login');
  if (suspendido) redirect('/cuenta-suspendida');

  const permissions = await getUserPermissions(user.id);
  if (!can(permissions, slug)) redirect('/admin/sin-acceso');

  return { userId: user.id, permissions };
}
