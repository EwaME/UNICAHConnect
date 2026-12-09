'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { marcarLeida, marcarTodasLeidas } from '@/lib/db/queries/notificaciones';
import type { ActionResult } from '@/types';

export async function marcarNotificacionLeidaAction(id: string): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };
  if (typeof id !== 'string' || id.length > 40) return { success: false, error: 'Notificación no válida' };

  await marcarLeida(user.id, id);
  revalidatePath('/', 'layout');
  return { success: true, data: undefined };
}

export async function marcarTodasLeidasAction(): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'No autenticado' };

  await marcarTodasLeidas(user.id);
  revalidatePath('/', 'layout');
  return { success: true, data: undefined };
}
