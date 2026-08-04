import { pgTable, uuid, text, boolean, integer, timestamp } from 'drizzle-orm/pg-core';

export type RolUsuario = 'estudiante' | 'docente' | 'admin';

// 1:1 con auth.users de Supabase. El rol de plataforma (estudiante/docente/admin)
// vive aquí para acceso rápido en UI; los permisos granulares del panel
// admin siguen en user_roles → role_permissions (rbac.ts).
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
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Perfil = typeof perfiles.$inferSelect;
export type NuevoPerfil = typeof perfiles.$inferInsert;
