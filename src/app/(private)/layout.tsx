import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { PrivateNavbar } from '@/components/layout/private-navbar';

export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Bloquear acceso si el correo no está verificado
  if (!user.email_confirmed_at) redirect('/verificar');

  const perfil = await getPerfilById(user.id);

  const displayName = perfil
    ? `${perfil.nombres} ${perfil.apellidos}`.trim()
    : user.email ?? 'Usuario';

  return (
    <div className="flex min-h-screen flex-col bg-brand-secondary">
      <PrivateNavbar
        displayName={displayName}
        avatarUrl={perfil?.avatarUrl ?? null}
        rol={perfil?.rol ?? 'estudiante'}
        userId={user.id}
      />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-8">
        {children}
      </main>
    </div>
  );
}
