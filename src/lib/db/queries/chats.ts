import 'server-only';
import { and, asc, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../index';
import { asignaturas, mensajesChat, perfiles } from '../schema';
import { patronContiene } from '@/lib/helpers/escape-like';

export async function listarSalas(busqueda?: string) {
  const filtro = busqueda?.trim()
    ? or(ilike(asignaturas.nombre, patronContiene(busqueda)), ilike(asignaturas.codigo, patronContiene(busqueda)))
    : undefined;
  return db
    .select({ id: asignaturas.id, nombre: asignaturas.nombre, codigo: asignaturas.codigo })
    .from(asignaturas)
    .where(and(eq(asignaturas.activo, true), filtro))
    .orderBy(asc(asignaturas.nombre))
    .limit(200);
}

export async function getSala(asignaturaId: string) {
  const [row] = await db
    .select({ id: asignaturas.id, nombre: asignaturas.nombre, codigo: asignaturas.codigo })
    .from(asignaturas)
    .where(and(eq(asignaturas.id, asignaturaId), eq(asignaturas.activo, true)));
  return row ?? null;
}

/** Últimos mensajes visibles, del más viejo al más nuevo. */
export async function listarMensajes(asignaturaId: string, limite = 100) {
  const filas = await db
    .select({
      id: mensajesChat.id,
      autorId: mensajesChat.autorId,
      contenido: mensajesChat.contenido,
      createdAt: mensajesChat.createdAt,
      autorNombres: perfiles.nombres,
      autorApellidos: perfiles.apellidos,
      autorAvatarUrl: perfiles.avatarUrl,
    })
    .from(mensajesChat)
    .leftJoin(perfiles, eq(perfiles.id, mensajesChat.autorId))
    .where(and(eq(mensajesChat.asignaturaId, asignaturaId), eq(mensajesChat.borrado, false)))
    .orderBy(desc(mensajesChat.createdAt))
    .limit(limite);
  return filas.reverse();
}

export type MensajeSala = Awaited<ReturnType<typeof listarMensajes>>[number];

export async function crearMensaje(data: { asignaturaId: string; autorId: string; contenido: string }) {
  const [row] = await db.insert(mensajesChat).values(data).returning({ id: mensajesChat.id });
  return row;
}
