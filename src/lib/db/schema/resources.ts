import { pgTable, uuid, text, integer, bigint, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';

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
    subject: text('subject'),
    categoryId: uuid('category_id').references(() => resourceCategories.id),
    fileUrl: text('file_url').notNull(),
    fileType: text('file_type'),
    fileSize: bigint('file_size', { mode: 'number' }),
    uploadedBy: uuid('uploaded_by')
      .notNull()
      .references(() => perfiles.id),
    downloadsCount: integer('downloads_count').notNull().default(0),
    isFeatured: boolean('is_featured').notNull().default(false),
    activo: boolean('activo').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('resources_category_id_idx').on(t.categoryId),
    index('resources_uploaded_by_idx').on(t.uploadedBy),
    index('resources_is_featured_idx').on(t.isFeatured),
  ]
);

export type ResourceCategory = typeof resourceCategories.$inferSelect;
export type NewResourceCategory = typeof resourceCategories.$inferInsert;
export type Resource = typeof resources.$inferSelect;
export type NewResource = typeof resources.$inferInsert;
