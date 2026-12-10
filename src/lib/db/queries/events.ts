import { eq, and, or, ilike, gte, desc, asc, count } from 'drizzle-orm';
import { db } from '@/lib/db';
import { events, eventRegistrations, perfiles } from '@/lib/db/schema';
import type { NewEvent, NewEventRegistration } from '@/lib/db/schema';
import { filtroCampus } from './catalogos';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

export type { Event, EventRegistration } from '@/lib/db/schema';

export type EventFilters = {
  category?: string;
  upcoming?: boolean;
  search?: string;
  status?: 'draft' | 'published' | 'cancelled';
  /** RF-03: null o ausente = todos los campus. */
  campusId?: string | null;
};

export async function getEvents(filters: EventFilters = {}) {
  const conditions = [];
  if (filters.status) conditions.push(eq(events.status, filters.status));
  if (filters.category) conditions.push(eq(events.category, filters.category));
  if (filters.upcoming) conditions.push(gte(events.startAt, new Date()));
  const porCampus = filtroCampus(events.campusId, filters.campusId ?? null);
  if (porCampus) conditions.push(porCampus);
  if (filters.search) {
    conditions.push(or(ilike(events.title, `%${filters.search}%`), ilike(events.description, `%${filters.search}%`)));
  }

  return db
    .select()
    .from(events)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(events.startAt));
}

export async function getEventById(id: string) {
  const [row] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  return row ?? null;
}

export async function createEvent(data: NewEvent) {
  const [row] = await db.insert(events).values(data).returning();
  return row;
}

export async function updateEvent(id: string, data: Partial<NewEvent>) {
  const [row] = await db
    .update(events)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(events.id, id))
    .returning();
  return row;
}

export async function cancelarEvento(id: string) {
  const [row] = await db
    .update(events)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(events.id, id))
    .returning();
  return row;
}

export async function countEventRegistrations(eventId: string) {
  const [row] = await db
    .select({ total: count() })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, eventId), eq(eventRegistrations.status, 'confirmed')));
  return row?.total ?? 0;
}

export async function getEventRegistration(eventId: string, userId: string) {
  const [row] = await db
    .select()
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, eventId), eq(eventRegistrations.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function registerToEvent(data: NewEventRegistration) {
  const [row] = await db.insert(eventRegistrations).values(data).returning();
  return row;
}

export async function cancelRegistration(eventId: string, userId: string) {
  const [row] = await db
    .delete(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, eventId), eq(eventRegistrations.userId, userId)))
    .returning();
  return row ?? null;
}

export async function getRegistrationsForEvent(eventId: string) {
  return db
    .select({
      id: eventRegistrations.id,
      status: eventRegistrations.status,
      registeredAt: eventRegistrations.registeredAt,
      userId: perfiles.id,
      nombres: perfiles.nombres,
      apellidos: perfiles.apellidos,
      correoInstitucional: perfiles.correoInstitucional,
    })
    .from(eventRegistrations)
    .innerJoin(perfiles, eq(perfiles.id, eventRegistrations.userId))
    .where(eq(eventRegistrations.eventId, eventId))
    .orderBy(desc(eventRegistrations.registeredAt));
}

export async function getMyRegistrations(userId: string) {
  return db
    .select({
      registrationId: eventRegistrations.id,
      status: eventRegistrations.status,
      registeredAt: eventRegistrations.registeredAt,
      event: events,
    })
    .from(eventRegistrations)
    .innerJoin(events, eq(events.id, eventRegistrations.eventId))
    .where(eq(eventRegistrations.userId, userId))
    .orderBy(asc(events.startAt));
}

export async function getRecommendedEvents(userId: string, limit = 4, campusId: string | null = null) {
  const misCategorias = await db
    .selectDistinct({ category: events.category })
    .from(eventRegistrations)
    .innerJoin(events, eq(events.id, eventRegistrations.eventId))
    .where(eq(eventRegistrations.userId, userId));

  const categorias = misCategorias.map((c) => c.category).filter((c): c is string => !!c);
  if (categorias.length === 0) return [];

  return db
    .select()
    .from(events)
    .where(
      and(
        eq(events.status, 'published'),
        gte(events.startAt, new Date()),
        or(...categorias.map((c) => eq(events.category, c))),
        filtroCampus(events.campusId, campusId)
      )
    )
    .orderBy(asc(events.startAt))
    .limit(limit);
}

/** Panel admin: todos los estados, con su creador. */
export async function contarEventosAdmin() {
  return db.$count(events);
}

export async function listarEventosAdmin(pagina = 1) {
  return db
    .select({
      id: events.id,
      title: events.title,
      startAt: events.startAt,
      status: events.status,
      location: events.location,
      creadorNombres: perfiles.nombres,
      creadorApellidos: perfiles.apellidos,
    })
    .from(events)
    .leftJoin(perfiles, eq(events.createdBy, perfiles.id))
    .orderBy(desc(events.startAt))
    .limit(POR_PAGINA)
    .offset(desplazamiento(pagina));
}

export type EventoAdmin = Awaited<ReturnType<typeof listarEventosAdmin>>[number];
