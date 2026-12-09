import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { getPerfilById } from '@/lib/db/queries/perfiles';

export const getSessionUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, suspendido: false };

  const perfil = await getPerfilById(user.id);
  return { user, suspendido: perfil?.activo === false };
});

/** Usuario con sesion y cuenta no suspendida; null en cualquier otro caso. */
export async function getActiveUser() {
  const { user, suspendido } = await getSessionUser();
  return suspendido ? null : user;
}
