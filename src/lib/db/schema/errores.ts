import { pgTable, uuid, text, timestamp, index } from 'drizzle-orm/pg-core';

// Errores no controlados del servidor, capturados por instrumentation.ts.
export const erroresApp = pgTable(
  'errores_app',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    mensaje: text('mensaje').notNull(),
    digest: text('digest'),
    ruta: text('ruta'),
    metodo: text('metodo'),
    origen: text('origen'), // tipo de ruta de Next: Server Component, Server Action, Route Handler...
    stack: text('stack'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('errores_app_created_idx').on(t.createdAt)]
);

export type ErrorApp = typeof erroresApp.$inferSelect;
