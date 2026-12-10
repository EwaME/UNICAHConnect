'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { crearMensaje, getSala } from '@/lib/db/queries/chats';
import { mensajeChatSchema } from '@/lib/validations/moderacion';
import type { ActionResult } from '@/types';

// shortcut: sin límite de mensajes por minuto; agregarlo si aparece spam en el piloto.
export async function enviarMensajeAction(input: unknown): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'Debes iniciar sesión.' };

  const parsed = mensajeChatSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Mensaje no válido.' };

  if (!(await getSala(parsed.data.asignaturaId))) return { success: false, error: 'Esa sala no existe.' };

  await crearMensaje({ ...parsed.data, autorId: user.id });
  revalidatePath(`/chats/${parsed.data.asignaturaId}`);
  return { success: true, data: undefined };
}
