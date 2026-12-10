'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GraduationCap, LogOut, Menu, PanelLeftClose, Home, type LucideIcon } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ADMIN_NAV } from '@/config/admin-nav';
import { cn } from '@/lib/utils';
import { logoutAction } from '@/app/(admin)/logout-action';

type NavItem = { href: string; label: string; icon: LucideIcon };

type Props = {
  permissions: string[];
  displayName: string;
  email: string | null;
};

const COLLAPSE_KEY = 'admin-sidebar-collapsed';

function NavLinks({
  items,
  pathname,
  collapsed,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <>
      {items.map((item) => {
        const active = pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors',
              collapsed && 'justify-center px-0',
              active
                ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            )}
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && item.label}
          </Link>
        );
      })}
    </>
  );
}

function UserFooter({
  displayName,
  email,
  collapsed,
}: {
  displayName: string;
  email: string | null;
  collapsed: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-2 border-t p-4', collapsed && 'flex-col gap-2 px-2 py-3')}>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-primary text-sm font-semibold text-white">
        {displayName.charAt(0).toUpperCase()}
      </div>
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{displayName}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
        </div>
      )}
      <form action={logoutAction}>
        <button
          type="submit"
          aria-label="Cerrar sesion"
          title={collapsed ? 'Cerrar sesion' : undefined}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-destructive"
        >
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

export function AdminSidebar({ permissions, displayName, email }: Props) {
  const pathname = usePathname();
  const items = ADMIN_NAV.filter((item) => permissions.includes(item.permission));
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // Se lee tras montar para no romper la hidratación (localStorage no existe en el servidor).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === 'true');
  }, []);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(COLLAPSE_KEY, String(next));
      return next;
    });
  }

  return (
    <>
      {/* Barra superior + drawer — solo mobile */}
      <div className="flex items-center justify-between gap-2 border-b bg-sidebar p-3 text-sidebar-foreground md:hidden">
        <div className="flex items-center gap-2">
          <GraduationCap className="size-6 text-brand-primary" strokeWidth={1.5} />
          <span className="font-bold text-brand-primary">UNICAH Connect</span>
        </div>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Abrir menu"
              className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            >
              <Menu className="size-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-72 flex-col bg-sidebar p-0 text-sidebar-foreground">
            <SheetHeader className="border-b px-4 py-3">
              <SheetTitle className="flex items-center gap-2">
                <GraduationCap className="size-6 text-brand-primary" strokeWidth={1.5} />
                <span className="font-bold text-brand-primary">UNICAH Connect</span>
              </SheetTitle>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
              <NavLinks items={items} pathname={pathname} collapsed={false} onNavigate={() => setMobileOpen(false)} />
            </div>
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 border-t px-4 py-3 text-sm text-muted-foreground hover:text-foreground"
            >
              <Home className="size-4 shrink-0" /> Volver al portal
            </Link>
            <UserFooter displayName={displayName} email={email} collapsed={false} />
          </SheetContent>
        </Sheet>
      </div>

      {/* Sidebar fija — desktop */}
      <nav
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col self-start border-r bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b p-4">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <GraduationCap className="size-6 shrink-0 text-brand-primary" strokeWidth={1.5} />
              <span className="font-bold text-brand-primary text-sm">UNICAH Connect</span>
            </div>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expandir sidebar' : 'Colapsar sidebar'}
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground',
              collapsed && 'mx-auto'
            )}
          >
            {collapsed ? (
              <GraduationCap className="size-5 text-brand-primary" strokeWidth={1.5} />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-3">
          <NavLinks items={items} pathname={pathname} collapsed={collapsed} />
        </div>

        <Link
          href="/dashboard"
          title={collapsed ? 'Volver al portal' : undefined}
          className={cn(
            'flex items-center gap-2 border-t px-4 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground',
            collapsed && 'justify-center px-0'
          )}
        >
          <Home className="size-4 shrink-0" />
          {!collapsed && 'Volver al portal'}
        </Link>

        <UserFooter displayName={displayName} email={email} collapsed={collapsed} />
      </nav>
    </>
  );
}
