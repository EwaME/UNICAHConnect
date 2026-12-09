'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';

export async function getPostLoginUrl(): Promise<string> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return '/dashboard';
    const permisos = await getUserPermissions(user.id);
    return can(permisos, 'dashboard.view') ? '/admin' : '/dashboard';
  } catch {
    return '/dashboard';
  }
}
