'use server';

import { createClient } from '@/lib/supabase/server';
import { getPerfilById } from '@/lib/db/queries/perfiles';

export async function getPostLoginUrl(): Promise<string> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return '/dashboard';
    const perfil = await getPerfilById(user.id);
    return perfil?.rol === 'admin' ? '/admin' : '/dashboard';
  } catch {
    return '/dashboard';
  }
}
