'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { crearDenuncia, obtenerObjetoDenunciable } from '@/lib/db/queries/moderacion';
import { isUniqueViolation } from '@/lib/helpers/db-errors';
import { denunciaSchema } from '@/lib/validations/moderacion';
import type { ActionResult } from '@/types';

/** RF-10: cualquier usuario activo puede denunciar contenido ajeno. */
export async function crearDenunciaAction(input: unknown): Promise<ActionResult> {
  const user = await getActiveUser();
  if (!user) return { success: false, error: 'Debes iniciar sesión para denunciar.' };

  const parsed = denunciaSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  const { tipo, objetoId, motivo } = parsed.data;

  const objeto = await obtenerObjetoDenunciable(tipo, objetoId);
  if (!objeto) return { success: false, error: 'Ese contenido ya no está disponible.' };
  if (objeto.autorId === user.id) return { success: false, error: 'No puedes denunciar tu propio contenido.' };

  try {
    await crearDenuncia({ tipo, objetoId, motivo, denuncianteId: user.id, ...objeto });
  } catch (err) {
    if (isUniqueViolation(err)) return { success: false, error: 'Ya denunciaste este contenido; está en revisión.' };
    console.error('crearDenunciaAction:', err);
    return { success: false, error: 'No se pudo enviar la denuncia.' };
  }

  revalidatePath('/admin/moderacion');
  return { success: true, data: undefined };
}
