import { pgTable, uuid, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';
import { perfiles } from './usuarios';
import { asignaturas } from './catalogos';

export type TipoDenuncia = 'publicacion' | 'comentario' | 'recurso' | 'perfil' | 'mensaje';
export type EstadoDenuncia = 'pendiente' | 'resuelta' | 'descartada';

// RF-10. `resumen`, `url` y `autor_id` se copian al denunciar: el contenido puede borrarse
// después y la cola de moderación debe seguir mostrando qué se denunció.
export const denuncias = pgTable(
  'denuncias',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tipo: text('tipo').$type<TipoDenuncia>().notNull(),
    objetoId: uuid('objeto_id').notNull(),
    autorId: uuid('autor_id').references(() => perfiles.id, { onDelete: 'set null' }),
    resumen: text('resumen').notNull(),
    url: text('url'),
    denuncianteId: uuid('denunciante_id')
      .notNull()
      .references(() => perfiles.id, { onDelete: 'cascade' }),
    motivo: text('motivo').notNull(),
    estado: text('estado').$type<EstadoDenuncia>().default('pendiente').notNull(),
    resolucion: text('resolucion'),
    revisadaPor: uuid('revisada_por').references(() => perfiles.id, { onDelete: 'set null' }),
    revisadaEn: timestamp('revisada_en', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('denuncias_estado_idx').on(t.estado, t.createdAt),
    index('denuncias_objeto_idx').on(t.tipo, t.objetoId),
  ]
);

// RF-08. Salas públicas por asignatura; no hay mensajes privados.
export const mensajesChat = pgTable(
  'mensajes_chat',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    asignaturaId: uuid('asignatura_id')
      .notNull()
      .references(() => asignaturas.id),
    autorId: uuid('autor_id')
      .notNull()
      .references(() => perfiles.id, { onDelete: 'cascade' }),
    contenido: text('contenido').notNull(),
    borrado: boolean('borrado').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('mensajes_chat_sala_idx').on(t.asignaturaId, t.createdAt)]
);

export type Denuncia = typeof denuncias.$inferSelect;
export type MensajeChat = typeof mensajesChat.$inferSelect;
