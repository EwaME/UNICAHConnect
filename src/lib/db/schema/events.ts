import { pgTable, uuid, text, integer, timestamp, pgEnum, index, unique } from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';
import { campus } from './catalogos';

export const eventStatusEnum = pgEnum('event_status', ['draft', 'published', 'cancelled']);
export const eventRegistrationStatusEnum = pgEnum('event_registration_status', [
  'confirmed',
  'cancelled',
  'waitlisted',
]);

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: text('title').notNull(),
    description: text('description'),
    category: text('category'),
    location: text('location'),
    startAt: timestamp('start_at', { withTimezone: true }).notNull(),
    endAt: timestamp('end_at', { withTimezone: true }),
    capacity: integer('capacity'),
    imageUrl: text('image_url'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => perfiles.id),
    status: eventStatusEnum('status').notNull().default('published'),
    // NULL = visible en todos los campus (RF-03).
    campusId: uuid('campus_id').references(() => campus.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('events_start_at_idx').on(t.startAt),
    index('events_status_idx').on(t.status),
    index('events_campus_id_idx').on(t.campusId),
  ]
);

export const eventRegistrations = pgTable(
  'event_registrations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => perfiles.id, { onDelete: 'cascade' }),
    registeredAt: timestamp('registered_at', { withTimezone: true }).defaultNow().notNull(),
    status: eventRegistrationStatusEnum('status').notNull().default('confirmed'),
  },
  (t) => [
    index('event_registrations_event_id_idx').on(t.eventId),
    index('event_registrations_user_id_idx').on(t.userId),
    unique('event_registrations_event_id_user_id_unique').on(t.eventId, t.userId),
  ]
);

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type EventRegistration = typeof eventRegistrations.$inferSelect;
export type NewEventRegistration = typeof eventRegistrations.$inferInsert;
