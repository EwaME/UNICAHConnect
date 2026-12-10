import { asc, eq, and, or, isNull, inArray, type SQL, type AnyColumn } from 'drizzle-orm';
import { db } from '@/lib/db';
import { campus, carreras, asignaturas, asignaturaCarreras } from '@/lib/db/schema';
import type { NuevoCampus, NuevaCarrera, NuevaAsignatura } from '@/lib/db/schema';

export type { Campus, Carrera, Asignatura } from '@/lib/db/schema';

/**
 * Filtro RF-03 para cualquier tabla con `campus_id`: el contenido sin campus
 * (NULL) es de todos los campus y siempre se muestra. `null` = sin filtro.
 */
export function filtroCampus(columna: AnyColumn, campusId: string | null): SQL | undefined {
  if (!campusId) return undefined;
  return or(eq(columna, campusId), isNull(columna));
}

// ---------------------------------------------------------------- campus

export async function listarCampus(soloActivos = false) {
  return db
    .select()
    .from(campus)
    .where(soloActivos ? eq(campus.activo, true) : undefined)
    .orderBy(asc(campus.nombre));
}

export async function getCampusById(id: string) {
  const [row] = await db.select().from(campus).where(eq(campus.id, id)).limit(1);
  return row ?? null;
}

export async function getCampusActivoPorNombre(nombre: string) {
  const [row] = await db
    .select()
    .from(campus)
    .where(and(eq(campus.nombre, nombre), eq(campus.activo, true)))
    .limit(1);
  return row ?? null;
}

export async function crearCampus(data: NuevoCampus) {
  const [row] = await db.insert(campus).values(data).returning();
  return row;
}

export async function actualizarCampus(id: string, data: Partial<NuevoCampus>) {
  const [row] = await db.update(campus).set(data).where(eq(campus.id, id)).returning();
  return row ?? null;
}

// ---------------------------------------------------------------- carreras

export async function listarCarreras(soloActivas = false) {
  return db
    .select()
    .from(carreras)
    .where(soloActivas ? eq(carreras.activo, true) : undefined)
    .orderBy(asc(carreras.nombre));
}

export async function getCarreraById(id: string) {
  const [row] = await db.select().from(carreras).where(eq(carreras.id, id)).limit(1);
  return row ?? null;
}

export async function crearCarrera(data: NuevaCarrera) {
  const [row] = await db.insert(carreras).values(data).returning();
  return row;
}

export async function actualizarCarrera(id: string, data: Partial<NuevaCarrera>) {
  const [row] = await db.update(carreras).set(data).where(eq(carreras.id, id)).returning();
  return row ?? null;
}

export async function getCarrerasByIds(ids: string[]) {
  if (ids.length === 0) return [];
  return db.select().from(carreras).where(inArray(carreras.id, ids));
}

// ---------------------------------------------------------------- asignaturas

/** Condicion "la lleva esta carrera": comun, o vinculada en asignatura_carreras. */
export function asignaturaDeCarrera(carreraId: string): SQL {
  return or(
    eq(asignaturas.esComun, true),
    inArray(
      asignaturas.id,
      db
        .select({ id: asignaturaCarreras.asignaturaId })
        .from(asignaturaCarreras)
        .where(eq(asignaturaCarreras.carreraId, carreraId))
    )
  )!;
}

async function carrerasPorAsignatura(asignaturaIds: string[]) {
  const mapa = new Map<string, { id: string; nombre: string }[]>();
  if (asignaturaIds.length === 0) return mapa;

  const filas = await db
    .select({
      asignaturaId: asignaturaCarreras.asignaturaId,
      id: carreras.id,
      nombre: carreras.nombre,
    })
    .from(asignaturaCarreras)
    .innerJoin(carreras, eq(asignaturaCarreras.carreraId, carreras.id))
    .where(inArray(asignaturaCarreras.asignaturaId, asignaturaIds))
    .orderBy(asc(carreras.nombre));

  for (const { asignaturaId, id, nombre } of filas) {
    mapa.set(asignaturaId, [...(mapa.get(asignaturaId) ?? []), { id, nombre }]);
  }
  return mapa;
}

export async function listarAsignaturas(filtros: { soloActivas?: boolean; carreraId?: string } = {}) {
  const condiciones = [];
  if (filtros.soloActivas) condiciones.push(eq(asignaturas.activo, true));
  if (filtros.carreraId) condiciones.push(asignaturaDeCarrera(filtros.carreraId));

  const filas = await db
    .select({
      id: asignaturas.id,
      codigo: asignaturas.codigo,
      nombre: asignaturas.nombre,
      esComun: asignaturas.esComun,
      activo: asignaturas.activo,
    })
    .from(asignaturas)
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(asc(asignaturas.codigo));

  const relaciones = await carrerasPorAsignatura(filas.map((f) => f.id));
  return filas.map((f) => ({ ...f, carreras: relaciones.get(f.id) ?? [] }));
}

export type AsignaturaConCarreras = Awaited<ReturnType<typeof listarAsignaturas>>[number];

export async function getAsignaturaById(id: string) {
  const [row] = await db.select().from(asignaturas).where(eq(asignaturas.id, id)).limit(1);
  if (!row) return null;
  const relaciones = await carrerasPorAsignatura([id]);
  return { ...row, carreraIds: (relaciones.get(id) ?? []).map((c) => c.id) };
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Reemplaza las carreras de una asignatura. Son filas de relacion, no registros de negocio. */
async function reemplazarCarreras(tx: Tx, asignaturaId: string, carreraIds: string[]) {
  await tx.delete(asignaturaCarreras).where(eq(asignaturaCarreras.asignaturaId, asignaturaId));
  if (carreraIds.length === 0) return;
  await tx.insert(asignaturaCarreras).values(carreraIds.map((carreraId) => ({ asignaturaId, carreraId })));
}

export async function crearAsignatura(data: NuevaAsignatura, carreraIds: string[]) {
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(asignaturas).values(data).returning();
    await reemplazarCarreras(tx, row.id, data.esComun ? [] : carreraIds);
    return row;
  });
}

export async function actualizarAsignatura(
  id: string,
  data: Partial<NuevaAsignatura>,
  carreraIds?: string[]
) {
  return db.transaction(async (tx) => {
    const [row] = await tx.update(asignaturas).set(data).where(eq(asignaturas.id, id)).returning();
    if (row && carreraIds) await reemplazarCarreras(tx, id, row.esComun ? [] : carreraIds);
    return row ?? null;
  });
}
