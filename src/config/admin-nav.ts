import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  History,
  FileText,
  Calendar,
  BookOpen,
  BarChart3,
  UserPlus,
  Bug,
  MapPin,
  GraduationCap,
  BookMarked,
  Flag,
} from 'lucide-react';

export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: string;
};

export const ADMIN_NAV: AdminNavItem[] = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, permission: 'dashboard.view' },
  { label: 'Moderación', href: '/admin/moderacion', icon: Flag, permission: 'moderacion.view' },
  { label: 'Usuarios', href: '/admin/usuarios', icon: Users, permission: 'usuarios.view' },
  { label: 'Solicitudes', href: '/admin/solicitudes', icon: UserPlus, permission: 'solicitudes.view' },
  { label: 'Publicaciones', href: '/admin/publicaciones', icon: FileText, permission: 'publicaciones.view' },
  { label: 'Eventos', href: '/admin/eventos', icon: Calendar, permission: 'eventos.view' },
  { label: 'Recursos', href: '/admin/recursos', icon: BookOpen, permission: 'recursos.view' },
  { label: 'Campus', href: '/admin/campus', icon: MapPin, permission: 'campus.view' },
  { label: 'Carreras', href: '/admin/carreras', icon: GraduationCap, permission: 'carreras.view' },
  { label: 'Asignaturas', href: '/admin/asignaturas', icon: BookMarked, permission: 'asignaturas.view' },
  { label: 'Reportes', href: '/admin/reportes', icon: BarChart3, permission: 'reportes.view' },
  { label: 'Roles y Permisos', href: '/admin/roles', icon: ShieldCheck, permission: 'roles.view' },
  { label: 'Auditorías', href: '/admin/auditorias', icon: History, permission: 'auditorias.view' },
  { label: 'Errores', href: '/admin/errores', icon: Bug, permission: 'errores.view' },
];
