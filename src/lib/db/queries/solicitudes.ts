import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { solicitudesAcceso, perfiles } from '@/lib/db/schema';
import type { EstadoSolicitud, NuevaSolicitudAcceso } from '@/lib/db/schema';

export async function crearSolicitud(data: NuevaSolicitudAcceso) {
  const [row] = await db.insert(solicitudesAcceso).values(data).returning();
  return row;
}

export async function getSolicitudById(id: string) {
  const [row] = await db.select().from(solicitudesAcceso).where(eq(solicitudesAcceso.id, id)).limit(1);
  return row ?? null;
}

export async function existePerfilConCorreo(correo: string) {
  const [row] = await db
    .select({ id: perfiles.id })
    .from(perfiles)
    .where(eq(perfiles.correoInstitucional, correo))
    .limit(1);
  return !!row;
}

export async function existeSolicitudPendiente(correo: string) {
  const [row] = await db
    .select({ id: solicitudesAcceso.id })
    .from(solicitudesAcceso)
    .where(and(eq(solicitudesAcceso.correo, correo), eq(solicitudesAcceso.estado, 'pendiente')))
    .limit(1);
  return !!row;
}

export async function listarSolicitudes(estado?: EstadoSolicitud) {
  return db
    .select()
    .from(solicitudesAcceso)
    .where(estado ? eq(solicitudesAcceso.estado, estado) : undefined)
    .orderBy(desc(solicitudesAcceso.createdAt))
    .limit(200);
}

export async function contarSolicitudesPendientes() {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(solicitudesAcceso)
    .where(eq(solicitudesAcceso.estado, 'pendiente'));
  return row?.total ?? 0;
}

/**
 * Transicion atomica desde 'pendiente'. Devuelve null si otra revision ya la tomo,
 * asi dos admins no pueden resolver la misma solicitud dos veces.
 */
export async function resolverSolicitud(
  id: string,
  estado: Exclude<EstadoSolicitud, 'pendiente'>,
  revisadoPor: string,
  extra: { motivoRechazo?: string } = {}
) {
  const [row] = await db
    .update(solicitudesAcceso)
    .set({ estado, revisadoPor, revisadoEn: new Date(), motivoRechazo: extra.motivoRechazo ?? null })
    .where(and(eq(solicitudesAcceso.id, id), eq(solicitudesAcceso.estado, 'pendiente')))
    .returning();
  return row ?? null;
}

export async function revertirSolicitudAPendiente(id: string) {
  await db
    .update(solicitudesAcceso)
    .set({ estado: 'pendiente', revisadoPor: null, revisadoEn: null })
    .where(eq(solicitudesAcceso.id, id));
}

export async function vincularUsuarioASolicitud(id: string, usuarioId: string) {
  await db.update(solicitudesAcceso).set({ usuarioId }).where(eq(solicitudesAcceso.id, id));
}
