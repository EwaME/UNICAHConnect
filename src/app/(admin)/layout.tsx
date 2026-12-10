import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { getUserPermissions } from '@/lib/rbac/get-user-permissions';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { AdminSidebar } from '@/components/admin/admin-sidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, suspendido } = await getSessionUser();

  if (!user) redirect('/login');
  if (suspendido) redirect('/cuenta-suspendida');

  const permissions = [...(await getUserPermissions(user.id))];
  const perfil = await getPerfilById(user.id);
  const nombreCompleto = [perfil?.nombres, perfil?.apellidos].filter(Boolean).join(' ');
  const displayName = nombreCompleto || user.email || 'Usuario';
  const email = user.email ?? null;

  // Sin ningún permiso de panel (p. ej. un estudiante) no se dibuja la barra lateral:
  // la página lo manda a /admin/sin-acceso y no debe verse un panel vacío con su nombre.
  if (permissions.length === 0) {
    return <main className="admin-theme flex min-h-screen items-center justify-center bg-muted p-6">{children}</main>;
  }

  return (
    <div className="admin-theme flex min-h-screen flex-col bg-muted md:flex-row">
      <AdminSidebar permissions={permissions} displayName={displayName} email={email} />
      <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
