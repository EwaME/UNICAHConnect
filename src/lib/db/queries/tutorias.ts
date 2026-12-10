import { and, asc, desc, eq, exists, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import {
  asignaturas,
  perfiles,
  solicitudesTutoria,
  tutorAsignaturas,
  tutorDisponibilidad,
  tutores,
  valoracionesTutoria,
} from '@/lib/db/schema';
import type { EstadoSolicitudTutoria, ModalidadTutoria } from '@/lib/db/schema';
import type { PerfilTutorInput } from '@/lib/validations/tutorias';

export type FiltrosTutores = {
  busqueda?: string;
  asignaturaId?: string;
  dia?: number;
  /** RF-03: nombre del campus elegido en el selector global; ausente = todos. */
  campusNombre?: string;
};

export type BloqueDisponibilidad = { diaSemana: number; horaInicio: string; horaFin: string };
export type AsignaturaTutor = { id: string; codigo: string; nombre: string };

/** Escapa los comodines de ILIKE para que "50%" busque literalmente "50%". */
function patronIlike(texto: string) {
  return `%${texto.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

const promedioValoraciones = sql<number | null>`(
  select round(avg(${valoracionesTutoria.puntuacion})::numeric, 1)::float
  from ${valoracionesTutoria} where ${valoracionesTutoria.tutorId} = ${tutores.id}
)`;
const totalValoraciones = sql<number>`(
  select count(*)::int from ${valoracionesTutoria} where ${valoracionesTutoria.tutorId} = ${tutores.id}
)`;

// Solo campos publicos del perfil: nunca telefono ni numero de cuenta.
const camposPublicosTutor = {
  id: tutores.id,
  descripcion: tutores.descripcion,
  modalidad: tutores.modalidad,
  activo: tutores.activo,
  nombres: perfiles.nombres,
  apellidos: perfiles.apellidos,
  avatarUrl: perfiles.avatarUrl,
  carrera: perfiles.carrera,
  campus: perfiles.campus,
  biografia: perfiles.biografia,
  egresado: perfiles.egresado,
  promedio: promedioValoraciones,
  totalValoraciones,
};

function ofreceAsignatura(condicion: SQL) {
  return exists(
    db
      .select({ uno: sql`1` })
      .from(tutorAsignaturas)
      .innerJoin(asignaturas, eq(asignaturas.id, tutorAsignaturas.asignaturaId))
      .where(and(eq(tutorAsignaturas.tutorId, tutores.id), eq(asignaturas.activo, true), condicion))
  );
}

/** Asignaturas activas del catalogo que ofrece cada tutor, y sus horarios. */
async function adjuntarHorariosYAsignaturas<T extends { id: string }>(filas: T[]) {
  if (filas.length === 0) return [];
  const ids = filas.map((f) => f.id);

  const [ofertas, horarios] = await Promise.all([
    db
      .select({
        tutorId: tutorAsignaturas.tutorId,
        id: asignaturas.id,
        codigo: asignaturas.codigo,
        nombre: asignaturas.nombre,
      })
      .from(tutorAsignaturas)
      .innerJoin(asignaturas, eq(asignaturas.id, tutorAsignaturas.asignaturaId))
      .where(and(inArray(tutorAsignaturas.tutorId, ids), eq(asignaturas.activo, true)))
      .orderBy(asc(asignaturas.nombre)),
    db
      .select({
        tutorId: tutorDisponibilidad.tutorId,
        diaSemana: tutorDisponibilidad.diaSemana,
        horaInicio: tutorDisponibilidad.horaInicio,
        horaFin: tutorDisponibilidad.horaFin,
      })
      .from(tutorDisponibilidad)
      .where(inArray(tutorDisponibilidad.tutorId, ids))
      .orderBy(asc(tutorDisponibilidad.diaSemana), asc(tutorDisponibilidad.horaInicio)),
  ]);

  return filas.map((fila) => ({
    ...fila,
    asignaturas: ofertas
      .filter((a) => a.tutorId === fila.id)
      .map(({ id, codigo, nombre }): AsignaturaTutor => ({ id, codigo, nombre })),
    disponibilidad: horarios
      .filter((h) => h.tutorId === fila.id)
      .map(({ diaSemana, horaInicio, horaFin }): BloqueDisponibilidad => ({ diaSemana, horaInicio, horaFin })),
  }));
}

export async function listarTutores(filtros: FiltrosTutores = {}) {
  const condiciones = [eq(tutores.activo, true), eq(perfiles.activo, true)];

  if (filtros.busqueda) {
    const patron = patronIlike(filtros.busqueda);
    condiciones.push(
      or(
        ilike(perfiles.nombres, patron),
        ilike(perfiles.apellidos, patron),
        ofreceAsignatura(or(ilike(asignaturas.nombre, patron), ilike(asignaturas.codigo, patron))!)
      )!
    );
  }
  if (filtros.asignaturaId) condiciones.push(ofreceAsignatura(eq(asignaturas.id, filtros.asignaturaId)));
  if (filtros.dia) {
    condiciones.push(
      exists(
        db
          .select({ uno: sql`1` })
          .from(tutorDisponibilidad)
          .where(and(eq(tutorDisponibilidad.tutorId, tutores.id), eq(tutorDisponibilidad.diaSemana, filtros.dia)))
      )
    );
  }
  if (filtros.campusNombre) condiciones.push(eq(perfiles.campus, filtros.campusNombre));

  const filas = await db
    .select(camposPublicosTutor)
    .from(tutores)
    .innerJoin(perfiles, eq(perfiles.id, tutores.id))
    .where(and(...condiciones))
    .orderBy(sql`${promedioValoraciones} desc nulls last`, asc(perfiles.nombres))
    .limit(100);

  return adjuntarHorariosYAsignaturas(filas);
}

export type TutorListado = Awaited<ReturnType<typeof listarTutores>>[number];

/** Para el filtro del directorio: asignaturas activas con al menos un tutor activo. */
export async function getAsignaturasConTutor() {
  return db
    .selectDistinct({ id: asignaturas.id, codigo: asignaturas.codigo, nombre: asignaturas.nombre })
    .from(tutorAsignaturas)
    .innerJoin(asignaturas, eq(asignaturas.id, tutorAsignaturas.asignaturaId))
    .innerJoin(tutores, eq(tutores.id, tutorAsignaturas.tutorId))
    .innerJoin(perfiles, eq(perfiles.id, tutores.id))
    .where(and(eq(asignaturas.activo, true), eq(tutores.activo, true), eq(perfiles.activo, true)))
    .orderBy(asc(asignaturas.nombre));
}

/** Perfil publico de un tutor (activo o no); null si no existe o su cuenta esta suspendida. */
export async function getTutorPublico(id: string) {
  const filas = await db
    .select(camposPublicosTutor)
    .from(tutores)
    .innerJoin(perfiles, eq(perfiles.id, tutores.id))
    .where(and(eq(tutores.id, id), eq(perfiles.activo, true)))
    .limit(1);
  const [tutor] = await adjuntarHorariosYAsignaturas(filas);
  return tutor ?? null;
}

export async function getPerfilTutorPropio(id: string) {
  const filas = await db
    .select({ id: tutores.id, descripcion: tutores.descripcion, modalidad: tutores.modalidad, activo: tutores.activo })
    .from(tutores)
    .where(eq(tutores.id, id))
    .limit(1);
  const [tutor] = await adjuntarHorariosYAsignaturas(filas);
  return tutor ?? null;
}

/** Cuantos de estos ids son asignaturas activas del catalogo. */
export async function contarAsignaturasActivas(ids: string[]) {
  if (ids.length === 0) return 0;
  const [fila] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(asignaturas)
    .where(and(inArray(asignaturas.id, ids), eq(asignaturas.activo, true)));
  return fila?.total ?? 0;
}

/**
 * Crea o reemplaza el perfil de tutor. Asignaturas y horarios son atributos del perfil
 * (no registros de negocio con historial), por eso se reemplazan completos.
 */
export async function guardarPerfilTutor(id: string, data: PerfilTutorInput) {
  const modalidad = data.modalidad as ModalidadTutoria;
  await db.transaction(async (tx) => {
    await tx
      .insert(tutores)
      .values({ id, descripcion: data.descripcion, modalidad })
      .onConflictDoUpdate({
        target: tutores.id,
        set: { descripcion: data.descripcion, modalidad, updatedAt: new Date() },
      });

    await tx.delete(tutorAsignaturas).where(eq(tutorAsignaturas.tutorId, id));
    await tx.insert(tutorAsignaturas).values(data.asignaturaIds.map((asignaturaId) => ({ tutorId: id, asignaturaId })));

    await tx.delete(tutorDisponibilidad).where(eq(tutorDisponibilidad.tutorId, id));
    await tx.insert(tutorDisponibilidad).values(data.disponibilidad.map((b) => ({ tutorId: id, ...b })));
  });
}

export async function setTutorActivo(id: string, activo: boolean) {
  const [fila] = await db
    .update(tutores)
    .set({ activo, updatedAt: new Date() })
    .where(eq(tutores.id, id))
    .returning({ id: tutores.id });
  return fila ?? null;
}

// ---------------------------------------------------------------------------
// Solicitudes
// ---------------------------------------------------------------------------

/** La solicitud con el nombre de su asignatura (para notificaciones y auditoria). */
export async function getSolicitudById(id: string) {
  const [fila] = await db
    .select({
      id: solicitudesTutoria.id,
      estudianteId: solicitudesTutoria.estudianteId,
      tutorId: solicitudesTutoria.tutorId,
      estado: solicitudesTutoria.estado,
      asignatura: asignaturas.nombre,
    })
    .from(solicitudesTutoria)
    .innerJoin(asignaturas, eq(asignaturas.id, solicitudesTutoria.asignaturaId))
    .where(eq(solicitudesTutoria.id, id))
    .limit(1);
  return fila ?? null;
}

export async function tieneSolicitudPendiente(estudianteId: string, tutorId: string) {
  const [fila] = await db
    .select({ id: solicitudesTutoria.id })
    .from(solicitudesTutoria)
    .where(
      and(
        eq(solicitudesTutoria.estudianteId, estudianteId),
        eq(solicitudesTutoria.tutorId, tutorId),
        eq(solicitudesTutoria.estado, 'pendiente')
      )
    )
    .limit(1);
  return !!fila;
}

export async function crearSolicitudTutoria(data: {
  estudianteId: string;
  tutorId: string;
  asignaturaId: string;
  fechaPropuesta: Date;
  lugar: string;
  nota: string | null;
}) {
  const [fila] = await db.insert(solicitudesTutoria).values(data).returning();
  return fila;
}

/**
 * Cambia el estado solo si sigue en `desde`: si otra peticion lo cambio antes,
 * no actualiza nada y devuelve null (evita carreras entre tutor y estudiante).
 */
export async function cambiarEstadoSolicitud(
  id: string,
  desde: EstadoSolicitudTutoria,
  hacia: EstadoSolicitudTutoria,
  motivo: string | null
) {
  const ahora = new Date();
  const [fila] = await db
    .update(solicitudesTutoria)
    .set({
      estado: hacia,
      updatedAt: ahora,
      ...(motivo !== null && { motivo }),
      ...((hacia === 'aceptada' || hacia === 'rechazada') && { respondidaEn: ahora }),
      ...(hacia === 'completada' && { completadaEn: ahora }),
    })
    .where(and(eq(solicitudesTutoria.id, id), eq(solicitudesTutoria.estado, desde)))
    .returning();
  return fila ?? null;
}

/**
 * Solicitudes donde el usuario participa, con los datos de la otra parte.
 * El filtro por participante es lo que impide ver solicitudes ajenas.
 */
export async function listarSolicitudes(userId: string, como: 'tutor' | 'estudiante') {
  const otraParte = como === 'tutor' ? solicitudesTutoria.estudianteId : solicitudesTutoria.tutorId;
  const propia = como === 'tutor' ? solicitudesTutoria.tutorId : solicitudesTutoria.estudianteId;

  return db
    .select({
      id: solicitudesTutoria.id,
      tutorId: solicitudesTutoria.tutorId,
      estudianteId: solicitudesTutoria.estudianteId,
      asignatura: asignaturas.nombre,
      fechaPropuesta: solicitudesTutoria.fechaPropuesta,
      lugar: solicitudesTutoria.lugar,
      nota: solicitudesTutoria.nota,
      estado: solicitudesTutoria.estado,
      motivo: solicitudesTutoria.motivo,
      createdAt: solicitudesTutoria.createdAt,
      otraParte: {
        id: perfiles.id,
        nombres: perfiles.nombres,
        apellidos: perfiles.apellidos,
        avatarUrl: perfiles.avatarUrl,
        correo: perfiles.correoInstitucional,
      },
      valoracion: {
        puntuacion: valoracionesTutoria.puntuacion,
        comentario: valoracionesTutoria.comentario,
      },
    })
    .from(solicitudesTutoria)
    .innerJoin(perfiles, eq(perfiles.id, otraParte))
    .innerJoin(asignaturas, eq(asignaturas.id, solicitudesTutoria.asignaturaId))
    .leftJoin(valoracionesTutoria, eq(valoracionesTutoria.solicitudId, solicitudesTutoria.id))
    .where(eq(propia, userId))
    .orderBy(
      sql`case ${solicitudesTutoria.estado} when 'pendiente' then 0 when 'aceptada' then 1 else 2 end`,
      desc(solicitudesTutoria.createdAt)
    )
    .limit(100);
}

export type SolicitudListado = Awaited<ReturnType<typeof listarSolicitudes>>[number];

export async function contarSolicitudesPendientesTutor(tutorId: string) {
  const [fila] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(solicitudesTutoria)
    .where(and(eq(solicitudesTutoria.tutorId, tutorId), eq(solicitudesTutoria.estado, 'pendiente')));
  return fila?.total ?? 0;
}

// ---------------------------------------------------------------------------
// Valoraciones
// ---------------------------------------------------------------------------

export async function existeValoracion(solicitudId: string) {
  const [fila] = await db
    .select({ id: valoracionesTutoria.id })
    .from(valoracionesTutoria)
    .where(eq(valoracionesTutoria.solicitudId, solicitudId))
    .limit(1);
  return !!fila;
}

export async function crearValoracion(data: {
  solicitudId: string;
  tutorId: string;
  estudianteId: string;
  puntuacion: number;
  comentario: string | null;
}) {
  const [fila] = await db.insert(valoracionesTutoria).values(data).returning();
  return fila;
}

export async function listarValoracionesTutor(tutorId: string, limite = 20) {
  return db
    .select({
      id: valoracionesTutoria.id,
      puntuacion: valoracionesTutoria.puntuacion,
      comentario: valoracionesTutoria.comentario,
      createdAt: valoracionesTutoria.createdAt,
      asignatura: asignaturas.nombre,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
    })
    .from(valoracionesTutoria)
    .innerJoin(solicitudesTutoria, eq(solicitudesTutoria.id, valoracionesTutoria.solicitudId))
    .innerJoin(asignaturas, eq(asignaturas.id, solicitudesTutoria.asignaturaId))
    .innerJoin(perfiles, eq(perfiles.id, valoracionesTutoria.estudianteId))
    .where(eq(valoracionesTutoria.tutorId, tutorId))
    .orderBy(desc(valoracionesTutoria.createdAt))
    .limit(limite);
}

/** 23505 = violacion de unicidad en Postgres. Drizzle puede envolver el error original en `cause`. */
export function esViolacionUnica(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const { code, cause } = err as { code?: string; cause?: unknown };
  return code === '23505' || esViolacionUnica(cause);
}
