import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Compass,
  FileText,
  Flag,
  Inbox,
  MessagesSquare,
  Search,
  ShieldCheck,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { contarSolicitudesPendientesTutor } from '@/lib/db/queries/tutorias';
import {
  contarDenunciasPendientes,
  contarRecursosPorAprobar,
  contarSolicitudesAccesoPendientes,
} from '@/lib/db/queries/dashboard-panel';
import type { RolUsuario } from '@/lib/db/schema';

type Acceso = { href: string; label: string; icon: LucideIcon; pendientes?: number };

/** Accesos de cada rol según su función. Los contadores solo se consultan para quien los atiende. */
async function accesosPorRol(rol: RolUsuario, userId: string): Promise<Acceso[]> {
  if (rol === 'admin') {
    const [denuncias, recursos, solicitudes] = await Promise.all([
      contarDenunciasPendientes(),
      contarRecursosPorAprobar(),
      contarSolicitudesAccesoPendientes(),
    ]);
    return [
      { href: '/admin', label: 'Panel admin', icon: ShieldCheck },
      { href: '/admin/usuarios', label: 'Usuarios', icon: Users },
      { href: '/admin/solicitudes', label: 'Solicitudes', icon: UserPlus, pendientes: solicitudes },
      { href: '/admin/moderacion', label: 'Moderación', icon: Flag, pendientes: denuncias + recursos },
      { href: '/eventos/nuevo', label: 'Crear evento', icon: CalendarPlus },
      { href: '/admin/reportes', label: 'Reportes', icon: BarChart3 },
    ];
  }

  if (rol === 'moderador') {
    const [denuncias, recursos] = await Promise.all([contarDenunciasPendientes(), contarRecursosPorAprobar()]);
    return [
      { href: '/admin/moderacion', label: 'Moderación', icon: Flag, pendientes: denuncias + recursos },
      { href: '/admin/publicaciones', label: 'Publicaciones', icon: FileText },
      { href: '/admin/recursos', label: 'Recursos', icon: BookOpen },
      { href: '/eventos', label: 'Eventos', icon: CalendarDays },
      { href: '/admin', label: 'Panel admin', icon: ShieldCheck },
    ];
  }

  if (rol === 'docente') {
    return [
      { href: '/tutorias/solicitudes', label: 'Solicitudes', icon: Inbox, pendientes: await contarSolicitudesPendientesTutor(userId) },
      { href: '/tutorias/perfil-tutor', label: 'Perfil de tutor', icon: UserCheck },
      { href: '/chats', label: 'Chats', icon: MessagesSquare },
      { href: '/recursos/subir', label: 'Subir material', icon: Upload },
      { href: '/recursos', label: 'Recursos', icon: BookOpen },
      { href: '/eventos', label: 'Eventos', icon: CalendarDays },
    ];
  }

  return [
    { href: '/tutorias', label: 'Buscar tutor', icon: Search },
    { href: '/tutorias/solicitudes', label: 'Mis tutorías', icon: Users },
    { href: '/recursos', label: 'Recursos', icon: BookOpen },
    { href: '/recursos/subir', label: 'Subir recurso', icon: Upload },
    { href: '/eventos', label: 'Eventos', icon: CalendarDays },
    { href: '/primer-ingreso', label: 'Primer ingreso', icon: Compass },
  ];
}

function saludo() {
  const hora = Number(
    new Intl.DateTimeFormat('es-HN', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Tegucigalpa' }).format(new Date())
  );
  if (hora < 12) return 'Buenos días';
  if (hora < 18) return 'Buenas tardes';
  return 'Buenas noches';
}

export async function AccesosRapidos({ rol, userId, nombre }: { rol: RolUsuario; userId: string; nombre: string }) {
  const accesos = await accesosPorRol(rol, userId);

  return (
    <section className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-center md:justify-between">
      <h1 className="text-xl font-bold tracking-tight">
        {saludo()}, {nombre}
      </h1>
      <nav aria-label="Accesos rápidos" className="flex gap-1 overflow-x-auto pt-1">
        {accesos.map(({ href, label, icon: Icon, pendientes }) => (
          <Link key={href} href={href} className="group flex w-24 shrink-0 flex-col items-center gap-1.5 text-center">
            <span className="relative flex size-11 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary transition-colors group-hover:bg-brand-primary group-hover:text-white">
              <Icon className="size-5" />
              {!!pendientes && (
                <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-4 text-white">
                  {pendientes > 9 ? '9+' : pendientes}
                  <span className="sr-only"> pendientes</span>
                </span>
              )}
            </span>
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground">{label}</span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
