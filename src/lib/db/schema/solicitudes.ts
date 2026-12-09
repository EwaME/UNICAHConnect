import { pgTable, uuid, text, integer, timestamp, index } from 'drizzle-orm/pg-core';

export type EstadoSolicitud = 'pendiente' | 'aprobada' | 'rechazada';

// Solicitud de acceso de graduados sin correo institucional activo.
// Al aprobarla, el trigger validar_correo_institucional deja crear la cuenta con ese correo.
export const solicitudesAcceso = pgTable(
  'solicitudes_acceso',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nombres: text('nombres').notNull(),
    apellidos: text('apellidos').notNull(),
    correo: text('correo').notNull(), // siempre en minusculas
    telefono: text('telefono'),
    numeroCuenta: text('numero_cuenta'),
    carrera: text('carrera').notNull(),
    anioEgreso: integer('anio_egreso').notNull(),
    mensaje: text('mensaje'),
    estado: text('estado').$type<EstadoSolicitud>().default('pendiente').notNull(),
    motivoRechazo: text('motivo_rechazo'),
    revisadoPor: uuid('revisado_por'),
    revisadoEn: timestamp('revisado_en', { withTimezone: true }),
    usuarioId: uuid('usuario_id'), // cuenta creada al aprobar
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('solicitudes_acceso_estado_idx').on(t.estado, t.createdAt)]
);

export type SolicitudAcceso = typeof solicitudesAcceso.$inferSelect;
export type NuevaSolicitudAcceso = typeof solicitudesAcceso.$inferInsert;
