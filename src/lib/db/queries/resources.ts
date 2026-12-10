import { eq, and, or, ilike, desc, asc, sql, getTableColumns, type SQL } from 'drizzle-orm';
import { db } from '@/lib/db';
import { resources, resourceCategories, asignaturas, carreras, campus, perfiles } from '@/lib/db/schema';
import type { NewResource } from '@/lib/db/schema';
import type { FormatoRecurso } from '@/lib/helpers/formato-recurso';
import { patronContiene } from '@/lib/helpers/escape-like';
import { filtroCampus } from './catalogos';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

export type { Resource, ResourceCategory } from '@/lib/db/schema';

export type ResourceFilters = {
  categoryId?: string;
  carreraId?: string;
  asignaturaId?: string;
  formato?: FormatoRecurso;
  search?: string;
  /** RF-03: null o ausente = todos los campus. */
  campusId?: string | null;
  limit?: number;
};

// Cada recurso viene con los nombres de su clasificacion para mostrarlos sin otra consulta.
const columnasConClasificacion = {
  ...getTableColumns(resources),
  asignaturaCodigo: asignaturas.codigo,
  asignaturaNombre: asignaturas.nombre,
  carreraNombre: carreras.nombre,
  campusNombre: campus.nombre,
};

function selectConClasificacion() {
  return db
    .select(columnasConClasificacion)
    .from(resources)
    .leftJoin(asignaturas, eq(resources.asignaturaId, asignaturas.id))
    .leftJoin(carreras, eq(resources.carreraId, carreras.id))
    .leftJoin(campus, eq(resources.campusId, campus.id));
}

export type ResourceListItem = Awaited<ReturnType<typeof getResources>>[number];

function condicionBusqueda(texto: string): SQL {
  const patron = patronContiene(texto);
  return or(
    ilike(resources.title, patron),
    ilike(resources.description, patron),
    ilike(resources.subject, patron),
    ilike(asignaturas.nombre, patron),
    ilike(asignaturas.codigo, patron)
  )!;
}

export async function getResources(filters: ResourceFilters = {}) {
  const conditions: (SQL | undefined)[] = [eq(resources.activo, true), eq(resources.estadoModeracion, 'aprobado')];
  conditions.push(filtroCampus(resources.campusId, filters.campusId ?? null));
  if (filters.categoryId) conditions.push(eq(resources.categoryId, filters.categoryId));
  if (filters.carreraId) conditions.push(eq(resources.carreraId, filters.carreraId));
  if (filters.asignaturaId) conditions.push(eq(resources.asignaturaId, filters.asignaturaId));
  if (filters.formato) conditions.push(eq(resources.formato, filters.formato));
  if (filters.search?.trim()) conditions.push(condicionBusqueda(filters.search));

  const query = selectConClasificacion()
    .where(and(...conditions))
    .orderBy(desc(resources.createdAt));
  return filters.limit ? query.limit(filters.limit) : query;
}

export async function getResourceById(id: string) {
  const [row] = await selectConClasificacion().where(eq(resources.id, id)).limit(1);
  return row ?? null;
}

export async function existeRecursoConArchivo(filePath: string) {
  const [row] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(eq(resources.filePath, filePath))
    .limit(1);
  return Boolean(row);
}

export async function createResource(data: NewResource) {
  const [row] = await db.insert(resources).values(data).returning();
  return row;
}

export async function updateResource(id: string, data: Partial<NewResource>) {
  const [row] = await db
    .update(resources)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(resources.id, id))
    .returning();
  return row;
}

export async function desactivarRecurso(id: string) {
  const [row] = await db
    .update(resources)
    .set({ activo: false, updatedAt: new Date() })
    .where(eq(resources.id, id))
    .returning();
  return row;
}

export async function incrementDownloadCount(id: string) {
  const [row] = await db
    .update(resources)
    .set({ downloadsCount: sql`${resources.downloadsCount} + 1` })
    .where(eq(resources.id, id))
    .returning();
  return row ?? null;
}

export async function getFeaturedResources(limit = 6, campusId: string | null = null) {
  return selectConClasificacion()
    .where(
      and(
        eq(resources.activo, true),
        eq(resources.estadoModeracion, 'aprobado'),
        eq(resources.isFeatured, true),
        filtroCampus(resources.campusId, campusId)
      )
    )
    .orderBy(desc(resources.createdAt))
    .limit(limit);
}

export async function getResourceCategories() {
  return db.select().from(resourceCategories).orderBy(asc(resourceCategories.name));
}

/** Panel admin: incluye pendientes, rechazados y desactivados. */
export async function contarRecursosAdmin() {
  return db.$count(resources);
}

export async function listarRecursosAdmin(pagina = 1) {
  return db
    .select({
      id: resources.id,
      title: resources.title,
      tipo: resources.tipo,
      activo: resources.activo,
      estadoModeracion: resources.estadoModeracion,
      createdAt: resources.createdAt,
      autorNombres: perfiles.nombres,
      autorApellidos: perfiles.apellidos,
    })
    .from(resources)
    .leftJoin(perfiles, eq(resources.uploadedBy, perfiles.id))
    .orderBy(desc(resources.createdAt))
    .limit(POR_PAGINA)
    .offset(desplazamiento(pagina));
}

export type RecursoAdmin = Awaited<ReturnType<typeof listarRecursosAdmin>>[number];

export async function activarRecurso(id: string) {
  const [row] = await db
    .update(resources)
    .set({ activo: true, updatedAt: new Date() })
    .where(eq(resources.id, id))
    .returning();
  return row;
}
