import { pgTable, uuid, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';
import { campus } from './catalogos';

export const categoriasPosts = pgTable('categorias_posts', {
  id: uuid('id').defaultRandom().primaryKey(),
  nombre: text('nombre').notNull(),
  slug: text('slug').unique().notNull(),
  descripcion: text('descripcion'),
  activo: boolean('activo').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const posts = pgTable('posts', {
  id: uuid('id').defaultRandom().primaryKey(),
  autorId: uuid('autor_id').notNull().references(() => perfiles.id, { onDelete: 'cascade' }),
  titulo: text('titulo'),
  contenido: text('contenido').notNull(),
  imagenUrl: text('imagen_url'),
  categoriaId: uuid('categoria_id').references(() => categoriasPosts.id, { onDelete: 'set null' }),
  borrado: boolean('borrado').default(false).notNull(),
  // NULL = visible en todos los campus (RF-03).
  campusId: uuid('campus_id').references(() => campus.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index('posts_campus_id_idx').on(t.campusId)]);

export const likesPosts = pgTable('likes_posts', {
  id: uuid('id').defaultRandom().primaryKey(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  usuarioId: uuid('usuario_id').notNull().references(() => perfiles.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const comentariosPosts = pgTable('comentarios_posts', {
  id: uuid('id').defaultRandom().primaryKey(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  autorId: uuid('autor_id').notNull().references(() => perfiles.id, { onDelete: 'cascade' }),
  contenido: text('contenido').notNull(),
  borrado: boolean('borrado').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type CategoriaPost = typeof categoriasPosts.$inferSelect;
export type PostModel = typeof posts.$inferSelect;
export type LikePost = typeof likesPosts.$inferSelect;
export type ComentarioPost = typeof comentariosPosts.$inferSelect;
