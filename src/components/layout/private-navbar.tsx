'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  GraduationCap,
  LayoutDashboard,
  User,
  Menu,
  LogOut,
  ChevronDown,
  FileText,
  Bell,
  Search,
  Users,
  MessagesSquare,
  Compass,
  CalendarDays,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { RolUsuario } from '@/lib/db/schema';
import { ROL_LABEL } from '@/lib/rbac/roles';
import { CampusSelector } from '@/components/layout/campus-selector';

type Props = {
  displayName: string;
  avatarUrl: string | null;
  rol: RolUsuario;
  puedeAdministrar: boolean;
  userId: string;
  noLeidas: number;
  campus: { id: string; nombre: string }[];
  campusSeleccionado: string;
};

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/feed', label: 'Feed & Publicaciones', icon: FileText },
  { href: '/tutorias', label: 'Tutorías', icon: Users },
  { href: '/eventos', label: 'Eventos', icon: CalendarDays },
  { href: '/chats', label: 'Chats', icon: MessagesSquare },
  { href: '/primer-ingreso', label: 'Primer ingreso', icon: Compass },
  { href: '/perfil', label: 'Mi Perfil', icon: User },
];

export function PrivateNavbar({
  displayName,
  avatarUrl,
  rol,
  puedeAdministrar,
  noLeidas,
  campus,
  campusSeleccionado,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link href="/dashboard" aria-label="UNICAH Connect, ir al dashboard" className="flex items-center gap-2">
          <GraduationCap className="size-7 text-brand-primary" strokeWidth={1.5} />
          <span className="hidden font-bold text-brand-primary sm:block">UNICAH Connect</span>
        </Link>

        {/* Nav desktop */}
        <nav className="hidden items-center gap-1 xl:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-brand-primary/10 text-brand-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <CampusSelector campus={campus} valor={campusSeleccionado} className="hidden w-44 xl:flex" />

          {/* Badge de rol */}
          <span className="hidden rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-xs font-medium capitalize text-brand-primary sm:block">
            {ROL_LABEL[rol]}
          </span>

          <Button variant="ghost" size="icon" asChild>
            <Link href="/buscar" aria-label="Buscar recursos y publicaciones">
              <Search className="size-5" />
            </Link>
          </Button>

          <Button variant="ghost" size="icon" className="relative" asChild>
            <Link
              href="/notificaciones"
              aria-label={noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}
            >
              <Bell className="size-5" />
              {noLeidas > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-4 text-white">
                  {noLeidas > 9 ? '9+' : noLeidas}
                </span>
              )}
            </Link>
          </Button>

          {/* Menú usuario */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="hidden gap-2 xl:flex" size="sm" aria-label={`Menú de ${displayName}`}>
                <Avatar className="size-7">
                  <AvatarImage src={avatarUrl ?? undefined} />
                  <AvatarFallback className="bg-brand-primary text-white text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-[120px] truncate text-sm">{displayName}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem asChild>
                <Link href="/perfil">
                  <User className="mr-2 size-4" /> Mi Perfil
                </Link>
              </DropdownMenuItem>
              {puedeAdministrar && (
                <DropdownMenuItem asChild>
                  <Link href="/admin">Panel Admin</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 size-4" /> Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Abrir menú">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <Avatar className="size-8">
                    <AvatarImage src={avatarUrl ?? undefined} />
                    <AvatarFallback className="bg-brand-primary text-white text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="text-sm font-medium">{displayName}</p>
                    <p className="text-xs text-muted-foreground">{ROL_LABEL[rol]}</p>
                  </div>
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-1.5 px-1">
                <p className="text-xs font-medium text-muted-foreground">Ver contenido de</p>
                <CampusSelector campus={campus} valor={campusSeleccionado} className="w-full" />
              </div>
              <nav className="mt-4 flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-brand-primary text-white'
                          : 'hover:bg-muted'
                      )}
                    >
                      <Icon className="size-4" /> {item.label}
                    </Link>
                  );
                })}
                {puedeAdministrar && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
                  >
                    Panel Admin
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="mt-4 flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="size-4" /> Cerrar sesión
                </button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
