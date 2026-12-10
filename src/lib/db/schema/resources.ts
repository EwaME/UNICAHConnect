import { sql } from 'drizzle-orm';
import { pgTable, uuid, text, integer, bigint, boolean, timestamp, index, check } from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';
import { campus, carreras, asignaturas } from './catalogos';
import type { FormatoRecurso } from '@/lib/helpers/formato-recurso';
import type { ProveedorVideo } from '@/lib/helpers/enlace-video';

export type TipoRecurso = 'archivo' | 'enlace';
export type EstadoModeracion = 'pendiente' | 'aprobado' | 'rechazado';

export const resourceCategories = pgTable('resource_categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const resources = pgTable(
  'resources',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: text('title').notNull(),
    description: text('description'),
    // Texto libre heredado; los recursos nuevos usan asignatura_id.
    subject: text('subject'),
    categoryId: uuid('category_id').references(() => resourceCategories.id),
    // archivo: file_url/file_path en Storage. enlace: video de YouTube o Drive (RF-09/RF-13).
    tipo: text('tipo').$type<TipoRecurso>().default('archivo').notNull(),
    formato: text('formato').$type<FormatoRecurso>(),
    fileUrl: text('file_url'),
    filePath: text('file_path'),
    fileType: text('file_type'),
    fileSize: bigint('file_size', { mode: 'number' }),
    enlaceUrl: text('enlace_url'),
    enlaceProveedor: text('enlace_proveedor').$type<ProveedorVideo>(),
    uploadedBy: uuid('uploaded_by')
      .notNull()
      .references(() => perfiles.id),
    // NULL = visible en todos los campus (RF-03).
    campusId: uuid('campus_id').references(() => campus.id),
    carreraId: uuid('carrera_id').references(() => carreras.id),
    asignaturaId: uuid('asignatura_id').references(() => asignaturas.id),
    // RF-06. false solo en recursos anteriores a la declaracion.
    declaracionAutoria: boolean('declaracion_autoria').default(false).notNull(),
    autoriaAceptadaAt: timestamp('autoria_aceptada_at', { withTimezone: true }),
    downloadsCount: integer('downloads_count').notNull().default(0),
    isFeatured: boolean('is_featured').notNull().default(false),
    activo: boolean('activo').notNull().default(true),
    // RF-11. Los recursos nuevos esperan aprobación; solo 'aprobado' es visible para todos.
    estadoModeracion: text('estado_moderacion').$type<EstadoModeracion>().notNull().default('pendiente'),
    motivoRechazo: text('motivo_rechazo'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('resources_category_id_idx').on(t.categoryId),
    index('resources_uploaded_by_idx').on(t.uploadedBy),
    index('resources_is_featured_idx').on(t.isFeatured),
    index('resources_campus_id_idx').on(t.campusId),
    index('resources_carrera_id_idx').on(t.carreraId),
    index('resources_asignatura_id_idx').on(t.asignaturaId),
    index('resources_formato_idx').on(t.formato),
    index('resources_estado_moderacion_idx').on(t.estadoModeracion),
    check(
      'resources_tipo_contenido_check',
      sql`(${t.tipo} = 'archivo' AND ${t.fileUrl} IS NOT NULL) OR (${t.tipo} = 'enlace' AND ${t.enlaceUrl} IS NOT NULL)`
    ),
  ]
);

export type ResourceCategory = typeof resourceCategories.$inferSelect;
export type NewResourceCategory = typeof resourceCategories.$inferInsert;
export type Resource = typeof resources.$inferSelect;
export type NewResource = typeof resources.$inferInsert;
