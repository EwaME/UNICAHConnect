'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  GraduationCap,
  LayoutDashboard,
  User,
  Menu,
  LogOut,
  FileText,
  Bell,
  Search,
  Users,
  MessagesSquare,
  Compass,
  CalendarDays,
  BookOpen,
  ShieldCheck,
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
  { href: '/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { href: '/feed', label: 'Feed', icon: FileText },
  { href: '/recursos', label: 'Recursos', icon: BookOpen },
  { href: '/tutorias', label: 'Tutorías', icon: Users },
  { href: '/eventos', label: 'Eventos', icon: CalendarDays },
  { href: '/chats', label: 'Chats', icon: MessagesSquare },
];

// Se usan poco: viven en el menú del usuario para no saturar la barra.
const MENU_ITEMS = [
  { href: '/perfil', label: 'Mi perfil', icon: User },
  { href: '/primer-ingreso', label: 'Primer ingreso', icon: Compass },
];

const ITEM_ADMIN = { href: '/admin', label: 'Panel admin', icon: ShieldCheck };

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
  const menuItems = puedeAdministrar ? [...MENU_ITEMS, ITEM_ADMIN] : MENU_ITEMS;
  const esActivo = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const avatar = (
    <Avatar className="size-8">
      <AvatarImage src={avatarUrl ?? undefined} />
      <AvatarFallback className="bg-brand-primary text-xs text-white">{initials}</AvatarFallback>
    </Avatar>
  );

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-4 sm:px-8">
        <Link href="/dashboard" aria-label="UNICAH Connect, ir al inicio" className="flex shrink-0 items-center gap-2">
          <GraduationCap className="size-6 text-brand-primary" strokeWidth={1.75} />
          <span className="hidden whitespace-nowrap text-sm font-bold text-brand-primary sm:block">UNICAH Connect</span>
        </Link>

        {/* Nav desktop */}
        <nav className="hidden h-full items-stretch gap-6 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={esActivo(item.href) ? 'page' : undefined}
              className={cn(
                'flex items-center whitespace-nowrap border-b-2 border-transparent pt-0.5 text-sm font-medium transition-colors',
                esActivo(item.href)
                  ? 'border-brand-primary text-brand-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <CampusSelector campus={campus} valor={campusSeleccionado} className="mr-2 hidden w-56 xl:flex" />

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
              <Button variant="ghost" size="icon" className="ml-1 hidden rounded-full lg:flex" aria-label={`Menú de ${displayName}`}>
                {avatar}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5">
                <p className="truncate text-sm font-medium">{displayName}</p>
                <p className="text-xs text-muted-foreground">{ROL_LABEL[rol]}</p>
              </div>
              <DropdownMenuSeparator />
              {menuItems.map(({ href, label, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                  <Link href={href}>
                    <Icon className="mr-2 size-4" /> {label}
                  </Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleLogout}>
                <LogOut className="mr-2 size-4" /> Cerrar sesión
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menú">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 overflow-y-auto">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  {avatar}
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
                {[...NAV_ITEMS, ...menuItems].map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                      esActivo(href) ? 'bg-brand-primary text-white' : 'hover:bg-muted'
                    )}
                  >
                    <Icon className="size-4" /> {label}
                  </Link>
                ))}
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
