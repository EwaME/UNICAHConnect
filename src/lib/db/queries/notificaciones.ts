import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { notificaciones } from '@/lib/db/schema';
import type { TipoNotificacion } from '@/lib/db/schema';

export type NuevaNotificacion = {
  usuarioId: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje?: string;
  url?: string;
};

/** Nunca lanza: una notificacion fallida no debe tumbar la accion que la origino. */
export async function notificar(items: NuevaNotificacion | NuevaNotificacion[]) {
  const lista = Array.isArray(items) ? items : [items];
  if (lista.length === 0) return;
  try {
    await db.insert(notificaciones).values(lista);
  } catch (err) {
    console.error('notificar: fallo al crear notificaciones', err);
  }
}

export async function listarNotificaciones(usuarioId: string, limite = 50) {
  return db
    .select()
    .from(notificaciones)
    .where(eq(notificaciones.usuarioId, usuarioId))
    .orderBy(desc(notificaciones.createdAt))
    .limit(limite);
}

export async function contarNoLeidas(usuarioId: string) {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(notificaciones)
    .where(and(eq(notificaciones.usuarioId, usuarioId), eq(notificaciones.leida, false)));
  return row?.total ?? 0;
}

// Filtrar por usuarioId evita marcar notificaciones ajenas aunque se adivine el id.
export async function marcarLeida(usuarioId: string, id: string) {
  await db
    .update(notificaciones)
    .set({ leida: true })
    .where(and(eq(notificaciones.id, id), eq(notificaciones.usuarioId, usuarioId)));
}

export async function marcarTodasLeidas(usuarioId: string) {
  await db
    .update(notificaciones)
    .set({ leida: true })
    .where(and(eq(notificaciones.usuarioId, usuarioId), eq(notificaciones.leida, false)));
}
