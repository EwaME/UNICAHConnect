'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { getCampusById } from '@/lib/db/queries/catalogos';
import { CAMPUS_TODOS, seleccionCampusSchema } from '@/lib/validations/catalogos';
import { CAMPUS_COOKIE } from '@/lib/campus/seleccion';
import type { ActionResult } from '@/types';

const UN_ANIO = 60 * 60 * 24 * 365;

/**
 * Cambia solo la preferencia de navegacion (cookie). No toca perfiles.campus ni se
 * audita: no modifica ningun registro de negocio.
 */
export async function seleccionarCampusAction(valor: unknown): Promise<ActionResult> {
  if (!(await getActiveUser())) return { success: false, error: 'No autenticado' };

  const parsed = seleccionCampusSchema.safeParse(valor);
  if (!parsed.success) return { success: false, error: 'Campus no válido.' };

  if (parsed.data !== CAMPUS_TODOS) {
    const campus = await getCampusById(parsed.data);
    if (!campus?.activo) return { success: false, error: 'Ese campus no está disponible.' };
  }

  (await cookies()).set(CAMPUS_COOKIE, parsed.data, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: UN_ANIO,
  });
  revalidatePath('/', 'layout');
  return { success: true, data: undefined };
}
