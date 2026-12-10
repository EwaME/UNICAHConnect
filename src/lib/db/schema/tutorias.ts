import {
  pgTable,
  uuid,
  text,
  boolean,
  smallint,
  time,
  timestamp,
  index,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';
import { asignaturas } from './catalogos';

export type ModalidadTutoria = 'presencial' | 'virtual' | 'ambas';
export type EstadoSolicitudTutoria = 'pendiente' | 'aceptada' | 'rechazada' | 'completada' | 'cancelada';

// "Tutor" es una capacidad del perfil, no un rol: cualquier usuario activo puede tener
// un registro aqui. El id es el mismo del perfil (1:1).
export const tutores = pgTable('tutores', {
  id: uuid('id')
    .primaryKey()
    .references(() => perfiles.id, { onDelete: 'cascade' }),
  descripcion: text('descripcion').notNull(),
  modalidad: text('modalidad').$type<ModalidadTutoria>().default('ambas').notNull(),
  activo: boolean('activo').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Las asignaturas salen del catalogo (Persona C). En el catalogo no se borran, se
// desactivan; por eso la FK a asignaturas no lleva cascade.
export const tutorAsignaturas = pgTable(
  'tutor_asignaturas',
  {
    tutorId: uuid('tutor_id')
      .notNull()
      .references(() => tutores.id, { onDelete: 'cascade' }),
    asignaturaId: uuid('asignatura_id')
      .notNull()
      .references(() => asignaturas.id),
  },
  (t) => [
    primaryKey({ columns: [t.tutorId, t.asignaturaId] }),
    index('tutor_asignaturas_asignatura_idx').on(t.asignaturaId),
  ]
);

// dia_semana: 1 = lunes ... 7 = domingo (ISO 8601).
export const tutorDisponibilidad = pgTable(
  'tutor_disponibilidad',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tutorId: uuid('tutor_id')
      .notNull()
      .references(() => tutores.id, { onDelete: 'cascade' }),
    diaSemana: smallint('dia_semana').notNull(),
    horaInicio: time('hora_inicio').notNull(),
    horaFin: time('hora_fin').notNull(),
  },
  (t) => [index('tutor_disponibilidad_tutor_idx').on(t.tutorId, t.diaSemana)]
);

export const solicitudesTutoria = pgTable(
  'solicitudes_tutoria',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    estudianteId: uuid('estudiante_id')
      .notNull()
      .references(() => perfiles.id, { onDelete: 'cascade' }),
    tutorId: uuid('tutor_id')
      .notNull()
      .references(() => tutores.id, { onDelete: 'cascade' }),
    asignaturaId: uuid('asignatura_id')
      .notNull()
      .references(() => asignaturas.id),
    fechaPropuesta: timestamp('fecha_propuesta', { withTimezone: true }).notNull(),
    lugar: text('lugar').notNull(),
    nota: text('nota'),
    estado: text('estado').$type<EstadoSolicitudTutoria>().default('pendiente').notNull(),
    // Motivo de rechazo o cancelacion, visible para ambas partes.
    motivo: text('motivo'),
    respondidaEn: timestamp('respondida_en', { withTimezone: true }),
    completadaEn: timestamp('completada_en', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('solicitudes_tutoria_tutor_idx').on(t.tutorId, t.estado, t.createdAt),
    index('solicitudes_tutoria_estudiante_idx').on(t.estudianteId, t.estado, t.createdAt),
  ]
);

export const valoracionesTutoria = pgTable(
  'valoraciones_tutoria',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    solicitudId: uuid('solicitud_id')
      .notNull()
      .unique()
      .references(() => solicitudesTutoria.id, { onDelete: 'cascade' }),
    tutorId: uuid('tutor_id')
      .notNull()
      .references(() => tutores.id, { onDelete: 'cascade' }),
    estudianteId: uuid('estudiante_id')
      .notNull()
      .references(() => perfiles.id, { onDelete: 'cascade' }),
    puntuacion: smallint('puntuacion').notNull(),
    comentario: text('comentario'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('valoraciones_tutoria_tutor_idx').on(t.tutorId, t.createdAt)]
);

export type Tutor = typeof tutores.$inferSelect;
export type SolicitudTutoria = typeof solicitudesTutoria.$inferSelect;
export type ValoracionTutoria = typeof valoracionesTutoria.$inferSelect;
