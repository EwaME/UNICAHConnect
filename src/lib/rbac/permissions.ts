export interface PermissionDef {
  slug: string;
  modulo: string;
  accion: 'view' | 'create' | 'edit' | 'deactivate';
  label: string;
}

const fullCrud = (modulo: string, label: string): PermissionDef[] => [
  { slug: `${modulo}.view`, modulo, accion: 'view', label: `Ver ${label}` },
  { slug: `${modulo}.create`, modulo, accion: 'create', label: `Crear ${label}` },
  { slug: `${modulo}.edit`, modulo, accion: 'edit', label: `Editar ${label}` },
  { slug: `${modulo}.deactivate`, modulo, accion: 'deactivate', label: `Desactivar ${label}` },
];

const viewOnly = (modulo: string, label: string): PermissionDef[] => [
  { slug: `${modulo}.view`, modulo, accion: 'view', label: `Ver ${label}` },
];

const viewEdit = (modulo: string, label: string): PermissionDef[] => [
  { slug: `${modulo}.view`, modulo, accion: 'view', label: `Ver ${label}` },
  { slug: `${modulo}.edit`, modulo, accion: 'edit', label: `Editar ${label}` },
];

export const PERMISSIONS: PermissionDef[] = [
  // Integrante 1 — Auth y Usuarios
  ...viewOnly('dashboard', 'Dashboard'),
  ...fullCrud('usuarios', 'Usuarios'),
  ...fullCrud('roles', 'Roles y Permisos'),
  ...viewOnly('auditorias', 'Auditorías'),
  ...viewEdit('solicitudes', 'Solicitudes de acceso'),
  ...viewOnly('errores', 'Errores de la aplicación'),

  // Integrante 2 — Publicaciones y Feed
  ...fullCrud('publicaciones', 'Publicaciones'),
  ...viewEdit('categorias_publicaciones', 'Categorías de Publicaciones'),

  // Integrante 3 — Eventos y Recursos
  ...fullCrud('eventos', 'Eventos'),
  ...fullCrud('recursos', 'Recursos'),

  // Integrante 4 — Dashboard Admin
  ...viewOnly('reportes', 'Reportes'),

  // Persona D — Denuncias y cola de moderación (RF-10, RF-11)
  ...viewEdit('moderacion', 'Moderación'),

  // Persona C — Catálogos académicos
  ...fullCrud('campus', 'Campus'),
  ...fullCrud('carreras', 'Carreras'),
  ...fullCrud('asignaturas', 'Asignaturas'),
];

export const ALL_PERMISSION_SLUGS = PERMISSIONS.map((p) => p.slug);
