import { and, asc, count, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  perfiles,
  posts,
  comentariosPosts,
  categoriasPosts,
  auditorias,
  events,
  eventRegistrations,
  resources,
  denuncias,
  solicitudesAcceso,
  erroresApp,
  tutores,
  solicitudesTutoria,
  valoracionesTutoria,
} from '@/lib/db/schema';

const DIA = 86_400_000;
const haceDias = (dias: number) => new Date(Date.now() - dias * DIA);
const total = { total: count() };

export async function contarDenunciasPendientes() {
  const [r] = await db.select(total).from(denuncias).where(eq(denuncias.estado, 'pendiente'));
  return r?.total ?? 0;
}

export async function contarRecursosPorAprobar() {
  const [r] = await db
    .select(total)
    .from(resources)
    .where(and(eq(resources.estadoModeracion, 'pendiente'), eq(resources.activo, true)));
  return r?.total ?? 0;
}

export async function contarSolicitudesAccesoPendientes() {
  const [r] = await db.select(total).from(solicitudesAcceso).where(eq(solicitudesAcceso.estado, 'pendiente'));
  return r?.total ?? 0;
}

export async function contarErroresRecientes() {
  const [r] = await db.select(total).from(erroresApp).where(gte(erroresApp.createdAt, haceDias(1)));
  return r?.total ?? 0;
}

export async function getKpiUsuarios() {
  const [[todos], [nuevos]] = await Promise.all([
    db.select(total).from(perfiles),
    db.select(total).from(perfiles).where(gte(perfiles.createdAt, haceDias(30))),
  ]);
  return { total: todos?.total ?? 0, nuevos: nuevos?.total ?? 0 };
}

export async function getKpiPublicaciones() {
  const [[todas], [nuevas], [anteriores]] = await Promise.all([
    db.select(total).from(posts).where(eq(posts.borrado, false)),
    db.select(total).from(posts).where(and(eq(posts.borrado, false), gte(posts.createdAt, haceDias(30)))),
    db
      .select(total)
      .from(posts)
      .where(and(eq(posts.borrado, false), gte(posts.createdAt, haceDias(60)), lt(posts.createdAt, haceDias(30)))),
  ]);
  return { total: todas?.total ?? 0, mes: nuevas?.total ?? 0, mesAnterior: anteriores?.total ?? 0 };
}

export async function getKpiEventos() {
  const [[proximos], [inscritos]] = await Promise.all([
    db.select(total).from(events).where(and(eq(events.status, 'published'), gte(events.startAt, new Date()))),
    db.select(total).from(eventRegistrations).where(eq(eventRegistrations.status, 'confirmed')),
  ]);
  return { proximos: proximos?.total ?? 0, inscripciones: inscritos?.total ?? 0 };
}

export async function getKpiRecursos() {
  const [r] = await db
    .select({
      total: count(),
      descargas: sql<number>`coalesce(sum(${resources.downloadsCount}), 0)::int`,
    })
    .from(resources)
    .where(and(eq(resources.activo, true), eq(resources.estadoModeracion, 'aprobado')));
  return { total: r?.total ?? 0, descargas: r?.descargas ?? 0 };
}

export async function getKpiTutorias() {
  const [[activos], [completadas], [nota]] = await Promise.all([
    db.select(total).from(tutores).where(eq(tutores.activo, true)),
    db.select(total).from(solicitudesTutoria).where(eq(solicitudesTutoria.estado, 'completada')),
    db
      .select({ promedio: sql<number | null>`round(avg(${valoracionesTutoria.puntuacion}), 1)::float` })
      .from(valoracionesTutoria),
  ]);
  return {
    tutores: activos?.total ?? 0,
    completadas: completadas?.total ?? 0,
    promedio: nota?.promedio ?? null,
  };
}

export type Periodo = 'dia' | 'semana' | 'mes';

const PERIODOS = {
  dia: { unidad: 'day', cuantos: 14, formato: { day: 'numeric', month: 'short' } },
  semana: { unidad: 'week', cuantos: 12, formato: { day: 'numeric', month: 'short' } },
  mes: { unidad: 'month', cuantos: 6, formato: { month: 'short' } },
} as const;

/** Publicaciones y comentarios por dia, semana o mes, incluyendo los periodos en cero. */
export async function getActividad(periodo: Periodo) {
  const { unidad, cuantos, formato } = PERIODOS[periodo];
  // Valores tomados de la constante de arriba, nunca de entrada del usuario.
  const u = sql.raw(`'${unidad}'`);
  const paso = sql.raw(`interval '1 ${unidad}'`);
  const atras = sql.raw(`interval '${cuantos - 1} ${unidad}'`);
  const rows = await db.execute<{ inicio: string; total: number }>(sql`
    with rango as (
      select generate_series(date_trunc(${u}, now()) - ${atras}, date_trunc(${u}, now()), ${paso}) as inicio
    ), actividad as (
      select ${posts.createdAt} as fecha from ${posts} where ${posts.borrado} = false
      union all
      select ${comentariosPosts.createdAt} from ${comentariosPosts} where ${comentariosPosts.borrado} = false
    )
    select to_char(r.inicio, 'YYYY-MM-DD') as inicio, count(a.fecha)::int as total
    from rango r
    left join actividad a on a.fecha >= r.inicio and a.fecha < r.inicio + ${paso}
    group by r.inicio order by r.inicio`);

  const fmt = new Intl.DateTimeFormat('es-HN', { ...formato, timeZone: 'UTC' });
  return [...rows].map((r) => ({ etiqueta: fmt.format(new Date(r.inicio)), valor: r.total }));
}

export async function getPublicacionesRecientes(limite = 3) {
  return db
    .select({
      id: posts.id,
      titulo: posts.titulo,
      contenido: posts.contenido,
      createdAt: posts.createdAt,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
      categoria: categoriasPosts.nombre,
    })
    .from(posts)
    .innerJoin(perfiles, eq(perfiles.id, posts.autorId))
    .leftJoin(categoriasPosts, eq(categoriasPosts.id, posts.categoriaId))
    .where(eq(posts.borrado, false))
    .orderBy(desc(posts.createdAt))
    .limit(limite);
}

export async function getAuditoriaReciente(limite = 3) {
  return db
    .select({ id: auditorias.id, accion: auditorias.accion, entidad: auditorias.entidad, createdAt: auditorias.createdAt })
    .from(auditorias)
    .orderBy(desc(auditorias.createdAt))
    .limit(limite);
}

export async function getProximosEventos(limite = 5) {
  return db
    .select({
      id: events.id,
      titulo: events.title,
      inicio: events.startAt,
      cupo: events.capacity,
      inscritos: sql<number>`count(${eventRegistrations.id})::int`,
    })
    .from(events)
    .leftJoin(
      eventRegistrations,
      and(eq(eventRegistrations.eventId, events.id), eq(eventRegistrations.status, 'confirmed'))
    )
    .where(and(eq(events.status, 'published'), gte(events.startAt, new Date())))
    .groupBy(events.id)
    .orderBy(asc(events.startAt))
    .limit(limite);
}

/** Altas por mes de los ultimos 6 meses, para la mini grafica del numero principal. */
export async function getUsuariosNuevosPorMes() {
  const rows = await db.execute<{ inicio: string; total: number }>(sql`
    with rango as (
      select generate_series(date_trunc('month', now()) - interval '5 month', date_trunc('month', now()), interval '1 month') as inicio
    )
    select to_char(r.inicio, 'YYYY-MM-DD') as inicio, count(p.id)::int as total
    from rango r
    left join ${perfiles} p on p.created_at >= r.inicio and p.created_at < r.inicio + interval '1 month'
    group by r.inicio order by r.inicio`);

  const fmt = new Intl.DateTimeFormat('es-HN', { month: 'short', timeZone: 'UTC' });
  return [...rows].map((r) => ({ etiqueta: fmt.format(new Date(r.inicio)), valor: r.total }));
}
