import { pgTable, uuid, text, boolean, timestamp, index, primaryKey } from 'drizzle-orm/pg-core';

export const campus = pgTable('campus', {
  id: uuid('id').primaryKey().defaultRandom(),
  nombre: text('nombre').notNull().unique(),
  ciudad: text('ciudad'),
  activo: boolean('activo').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const carreras = pgTable('carreras', {
  id: uuid('id').primaryKey().defaultRandom(),
  nombre: text('nombre').notNull().unique(),
  codigo: text('codigo').unique(),
  activo: boolean('activo').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// esComun = la llevan todas las carreras; si no, sus carreras estan en asignatura_carreras.
export const asignaturas = pgTable(
  'asignaturas',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    codigo: text('codigo').notNull().unique(),
    nombre: text('nombre').notNull(),
    esComun: boolean('es_comun').default(false).notNull(),
    activo: boolean('activo').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  }
);

export const asignaturaCarreras = pgTable(
  'asignatura_carreras',
  {
    asignaturaId: uuid('asignatura_id')
      .notNull()
      .references(() => asignaturas.id, { onDelete: 'cascade' }),
    carreraId: uuid('carrera_id')
      .notNull()
      .references(() => carreras.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.asignaturaId, t.carreraId] }),
    index('asignatura_carreras_carrera_id_idx').on(t.carreraId),
  ]
);

export type Campus = typeof campus.$inferSelect;
export type NuevoCampus = typeof campus.$inferInsert;
export type Carrera = typeof carreras.$inferSelect;
export type NuevaCarrera = typeof carreras.$inferInsert;
export type Asignatura = typeof asignaturas.$inferSelect;
export type NuevaAsignatura = typeof asignaturas.$inferInsert;
