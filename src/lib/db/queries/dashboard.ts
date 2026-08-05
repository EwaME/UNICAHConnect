import { count, countDistinct, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  perfiles,
  posts,
  categoriasPosts,
  events,
  eventRegistrations,
  resources,
} from '@/lib/db/schema';

export async function getResumenGeneral() {
  const [[usuarios], [publicaciones], [eventosTotal], [recursos], [descargas]] = await Promise.all([
    db.select({ total: count() }).from(perfiles),
    db.select({ total: count() }).from(posts).where(eq(posts.borrado, false)),
    db.select({ total: count() }).from(events),
    db.select({ total: count() }).from(resources).where(eq(resources.activo, true)),
    db.select({ total: sql<number>`coalesce(sum(${resources.downloadsCount}), 0)::int` }).from(resources),
  ]);

  const [eventosProximos] = await db
    .select({ total: count() })
    .from(events)
    .where(gte(events.startAt, new Date()));

  return {
    totalUsuarios: usuarios?.total ?? 0,
    totalPublicaciones: publicaciones?.total ?? 0,
    totalEventos: eventosTotal?.total ?? 0,
    eventosProximos: eventosProximos?.total ?? 0,
    totalRecursos: recursos?.total ?? 0,
    totalDescargas: descargas?.total ?? 0,
  };
}

export async function getUsuariosPorRol() {
  return db
    .select({ rol: perfiles.rol, total: count() })
    .from(perfiles)
    .groupBy(perfiles.rol)
    .orderBy(desc(count()));
}

export async function getPublicacionesPorCategoria() {
  const rows = await db
    .select({ categoria: categoriasPosts.nombre, total: count(posts.id) })
    .from(categoriasPosts)
    .leftJoin(posts, sql`${posts.categoriaId} = ${categoriasPosts.id} and ${posts.borrado} = false`)
    .groupBy(categoriasPosts.nombre)
    .orderBy(desc(count(posts.id)));

  return rows.map((r) => ({ categoria: r.categoria, total: r.total }));
}

export async function getActividadUltimos7Dias() {
  const rows = await db
    .select({
      dia: sql<string>`to_char(${posts.createdAt}, 'YYYY-MM-DD')`,
      total: count(),
    })
    .from(posts)
    .where(gte(posts.createdAt, sql`now() - interval '7 days'`))
    .groupBy(sql`to_char(${posts.createdAt}, 'YYYY-MM-DD')`);

  const porDia = new Map(rows.map((r) => [r.dia, r.total]));

  return Array.from({ length: 7 }).map((_, i) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - (6 - i));
    const clave = fecha.toISOString().slice(0, 10);
    return {
      dia: fecha.toLocaleDateString('es-HN', { weekday: 'short' }).replace('.', ''),
      valor: porDia.get(clave) ?? 0,
    };
  });
}

export async function getRecursosMasDescargados(limite = 5) {
  return db
    .select({
      id: resources.id,
      titulo: resources.title,
      descargas: resources.downloadsCount,
    })
    .from(resources)
    .where(eq(resources.activo, true))
    .orderBy(desc(resources.downloadsCount))
    .limit(limite);
}

export async function getEventosConMasInscritos(limite = 5) {
  return db
    .select({
      id: events.id,
      titulo: events.title,
      inscritos: countDistinct(eventRegistrations.id),
    })
    .from(events)
    .leftJoin(
      eventRegistrations,
      sql`${eventRegistrations.eventId} = ${events.id} and ${eventRegistrations.status} = 'confirmed'`
    )
    .groupBy(events.id, events.title)
    .orderBy(desc(countDistinct(eventRegistrations.id)))
    .limit(limite);
}
