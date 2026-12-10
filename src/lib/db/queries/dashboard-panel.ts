import { and, asc, count, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  perfiles,
  posts,
  comentariosPosts,
  events,
  eventRegistrations,
  resources,
  denuncias,
  solicitudesAcceso,
  erroresApp,
  auditorias,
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
  const [[todas], [nuevas]] = await Promise.all([
    db.select(total).from(posts).where(eq(posts.borrado, false)),
    db.select(total).from(posts).where(and(eq(posts.borrado, false), gte(posts.createdAt, haceDias(30)))),
  ]);
  return { total: todas?.total ?? 0, nuevas: nuevas?.total ?? 0 };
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

/** Publicaciones y comentarios por semana (lunes a domingo), incluyendo semanas en cero. */
export async function getActividadSemanal(semanas = 12) {
  const rows = await db.execute<{ semana: string; total: number }>(sql`
    with rango as (
      select generate_series(
        date_trunc('week', now()) - make_interval(weeks => ${semanas - 1}),
        date_trunc('week', now()),
        interval '1 week'
      ) as semana
    ), actividad as (
      select ${posts.createdAt} as fecha from ${posts} where ${posts.borrado} = false
      union all
      select ${comentariosPosts.createdAt} from ${comentariosPosts} where ${comentariosPosts.borrado} = false
    )
    select to_char(r.semana, 'YYYY-MM-DD') as semana, count(a.fecha)::int as total
    from rango r
    left join actividad a on a.fecha >= r.semana and a.fecha < r.semana + interval '1 week'
    group by r.semana order by r.semana`);

  const fmt = new Intl.DateTimeFormat('es-HN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return [...rows].map((r) => ({ etiqueta: fmt.format(new Date(r.semana)), valor: r.total }));
}

export async function getUsuariosNuevosPorMes(meses = 6) {
  const rows = await db.execute<{ mes: string; total: number }>(sql`
    with rango as (
      select generate_series(
        date_trunc('month', now()) - make_interval(months => ${meses - 1}),
        date_trunc('month', now()),
        interval '1 month'
      ) as mes
    )
    select to_char(r.mes, 'YYYY-MM-DD') as mes, count(p.id)::int as total
    from rango r
    left join ${perfiles} p on p.created_at >= r.mes and p.created_at < r.mes + interval '1 month'
    group by r.mes order by r.mes`);

  const fmt = new Intl.DateTimeFormat('es-HN', { month: 'short', timeZone: 'UTC' });
  return [...rows].map((r) => ({ etiqueta: fmt.format(new Date(r.mes)), valor: r.total }));
}

export async function getDenunciasRecientes(limite = 5) {
  return db
    .select({
      id: denuncias.id,
      tipo: denuncias.tipo,
      resumen: denuncias.resumen,
      motivo: denuncias.motivo,
      createdAt: denuncias.createdAt,
    })
    .from(denuncias)
    .where(eq(denuncias.estado, 'pendiente'))
    .orderBy(desc(denuncias.createdAt))
    .limit(limite);
}

export async function getRecursosPorAprobar(limite = 5) {
  return db
    .select({
      id: resources.id,
      titulo: resources.title,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
      createdAt: resources.createdAt,
    })
    .from(resources)
    .innerJoin(perfiles, eq(perfiles.id, resources.uploadedBy))
    .where(and(eq(resources.estadoModeracion, 'pendiente'), eq(resources.activo, true)))
    .orderBy(asc(resources.createdAt))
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

export async function getUsuariosRecientes(limite = 5) {
  return db
    .select({
      id: perfiles.id,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
      carrera: perfiles.carrera,
      createdAt: perfiles.createdAt,
    })
    .from(perfiles)
    .orderBy(desc(perfiles.createdAt))
    .limit(limite);
}

export async function getAuditoriaReciente(limite = 6) {
  return db
    .select({
      id: auditorias.id,
      accion: auditorias.accion,
      entidad: auditorias.entidad,
      createdAt: auditorias.createdAt,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
    })
    .from(auditorias)
    .leftJoin(perfiles, eq(perfiles.id, auditorias.usuarioId))
    .orderBy(desc(auditorias.createdAt))
    .limit(limite);
}
