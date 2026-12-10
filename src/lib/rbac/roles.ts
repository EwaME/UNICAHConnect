import type { RolUsuario } from '@/lib/db/schema';

type DefinicionRol = {
  /** Nombre del rol en la tabla `roles`. La etiqueta que ve el usuario sale de ROL_LABEL. */
  nombre: string;
  descripcion: string;
  /** 'todos' = cada permiso del catalogo; si no, la lista explicita de slugs. */
  permisos: readonly string[] | 'todos';
};

/**
 * Fuente unica de los roles de plataforma. `user_roles` guarda quien tiene cada rol y
 * `perfiles.rol` es solo una copia calculada por trigger (ver migracion 0003_roles_unificados).
 * Si se agrega o renombra un rol, actualizar tambien esa migracion.
 */
export const ROLES: Record<RolUsuario, DefinicionRol> = {
  admin: {
    nombre: 'Administrador',
    descripcion: 'Acceso total al panel de administración',
    permisos: 'todos',
  },
  moderador: {
    nombre: 'Moderador',
    descripcion: 'Modera publicaciones y recursos',
    permisos: [
      'dashboard.view',
      'publicaciones.view',
      'publicaciones.edit',
      'publicaciones.deactivate',
      'recursos.view',
      'recursos.edit',
      'recursos.deactivate',
      'eventos.view',
      'moderacion.view',
      'moderacion.edit',
    ],
  },
  docente: {
    nombre: 'Docente',
    descripcion: 'Tutor — ofrece tutorías y comparte material',
    permisos: [],
  },
  estudiante: {
    nombre: 'Estudiante',
    descripcion: 'Estudiante — acceso al portal',
    permisos: [],
  },
};

/** De mayor a menor privilegio; el primero que tenga el usuario es su rol visible. */
export const ROLES_ORDEN: readonly RolUsuario[] = ['admin', 'moderador', 'docente', 'estudiante'];

export const ROL_LABEL: Record<RolUsuario, string> = {
  admin: ROLES.admin.nombre,
  moderador: ROLES.moderador.nombre,
  // Se muestra como "Tutor"; el identificador interno sigue siendo `docente`.
  docente: 'Tutor',
  estudiante: ROLES.estudiante.nombre,
};

export function esRolUsuario(valor: unknown): valor is RolUsuario {
  return typeof valor === 'string' && Object.hasOwn(ROLES, valor);
}
