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

  return (
    <div className="admin-theme flex min-h-screen flex-col bg-muted md:flex-row">
      <AdminSidebar permissions={permissions} displayName={displayName} email={email} />
      <main className="flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
