import { pgTable, uuid, text, boolean, integer, timestamp } from 'drizzle-orm/pg-core';

export type RolUsuario = 'estudiante' | 'docente' | 'moderador' | 'admin';

// 1:1 con auth.users de Supabase. `rol` es una copia calculada por trigger desde
// user_roles (única fuente de roles); no se escribe directamente. Los permisos
// granulares salen de user_roles → role_permissions (rbac.ts).
export const perfiles = pgTable('perfiles', {
  id: uuid('id').primaryKey(), // = auth.users.id, no autogenerado
  nombres: text('nombres').notNull(),
  apellidos: text('apellidos').notNull(),
  correoInstitucional: text('correo_institucional').unique().notNull(),
  telefono: text('telefono'),
  avatarUrl: text('avatar_url'),
  numeroCuenta: text('numero_cuenta'),
  carrera: text('carrera'),
  añoAcademico: integer('año_academico'),
  biografia: text('biografia'),
  campus: text('campus').default('Dios Espíritu Santo').notNull(),
  rol: text('rol').$type<RolUsuario>().default('estudiante').notNull(),
  activo: boolean('activo').default(true).notNull(),
  // Lo fija el trigger al crear la cuenta desde una solicitud de graduado aprobada.
  egresado: boolean('egresado').default(false).notNull(),
  // NULL = aún no aceptó normas, privacidad y derechos de autor; el layout privado lo exige.
  normasAceptadasAt: timestamp('normas_aceptadas_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Perfil = typeof perfiles.$inferSelect;
export type NuevoPerfil = typeof perfiles.$inferInsert;
