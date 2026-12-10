import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import { contarNoLeidas } from '@/lib/db/queries/notificaciones';
import { PrivateNavbar } from '@/components/layout/private-navbar';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';

export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const { user, suspendido } = await getSessionUser();

  if (!user) redirect('/login');
  if (suspendido) redirect('/cuenta-suspendida');

  // Bloquear acceso si el correo no está verificado
  if (!user.email_confirmed_at) redirect('/verificar');

  const [perfil, permisos, noLeidas, seleccionCampus] = await Promise.all([
    getPerfilById(user.id),
    getUserPermissions(user.id),
    contarNoLeidas(user.id).catch(() => 0),
    getCampusSeleccionado(),
  ]);

  if (perfil && !perfil.normasAceptadasAt) redirect('/aceptar-normas');

  const displayName = perfil
    ? `${perfil.nombres} ${perfil.apellidos}`.trim()
    : user.email ?? 'Usuario';

  return (
    <div className="flex min-h-screen flex-col bg-brand-secondary">
      <PrivateNavbar
        displayName={displayName}
        avatarUrl={perfil?.avatarUrl ?? null}
        rol={perfil?.rol ?? 'estudiante'}
        puedeAdministrar={can(permisos, 'dashboard.view')}
        userId={user.id}
        noLeidas={noLeidas}
        campus={seleccionCampus.campus}
        campusSeleccionado={seleccionCampus.valor}
      />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-8">
        {children}
      </main>
    </div>
  );
}
