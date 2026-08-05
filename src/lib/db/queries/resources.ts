import { eq, and, or, ilike, desc, asc, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { resources, resourceCategories } from '@/lib/db/schema';
import type { NewResource } from '@/lib/db/schema';

export type { Resource, ResourceCategory } from '@/lib/db/schema';

export type ResourceFilters = {
  categoryId?: string;
  subject?: string;
  search?: string;
};

export async function getResources(filters: ResourceFilters = {}) {
  const conditions = [eq(resources.activo, true)];
  if (filters.categoryId) conditions.push(eq(resources.categoryId, filters.categoryId));
  if (filters.subject) conditions.push(eq(resources.subject, filters.subject));
  if (filters.search) {
    conditions.push(
      or(ilike(resources.title, `%${filters.search}%`), ilike(resources.description, `%${filters.search}%`))!
    );
  }

  return db
    .select()
    .from(resources)
    .where(and(...conditions))
    .orderBy(desc(resources.createdAt));
}

export async function getResourceById(id: string) {
  const [row] = await db.select().from(resources).where(eq(resources.id, id)).limit(1);
  return row ?? null;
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

export async function getFeaturedResources(limit = 6) {
  return db
    .select()
    .from(resources)
    .where(and(eq(resources.activo, true), eq(resources.isFeatured, true)))
    .orderBy(desc(resources.createdAt))
    .limit(limit);
}

export async function getResourceCategories() {
  return db.select().from(resourceCategories).orderBy(asc(resourceCategories.name));
}
