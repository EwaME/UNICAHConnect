import { pgTable, uuid, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';

export type TipoNotificacion = 'comentario' | 'like' | 'evento' | 'cuenta' | 'sistema' | 'tutoria';

export const notificaciones = pgTable(
  'notificaciones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    usuarioId: uuid('usuario_id')
      .notNull()
      .references(() => perfiles.id, { onDelete: 'cascade' }),
    tipo: text('tipo').$type<TipoNotificacion>().notNull(),
    titulo: text('titulo').notNull(),
    mensaje: text('mensaje'),
    url: text('url'),
    leida: boolean('leida').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('notificaciones_usuario_idx').on(t.usuarioId, t.leida, t.createdAt)]
);

export type Notificacion = typeof notificaciones.$inferSelect;
