'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  marcarNotificacionLeidaAction,
  marcarTodasLeidasAction,
} from '@/lib/actions/notificaciones';
import type { TipoNotificacion } from '@/lib/db/schema';

type Item = {
  id: string;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string | null;
  url: string | null;
  leida: boolean;
  createdAt: string;
};

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeStyle: 'short' });

export function NotificacionesClient({ items }: { items: Item[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const noLeidas = items.filter((n) => !n.leida).length;

  function marcarTodas() {
    startTransition(async () => {
      const res = await marcarTodasLeidasAction();
      if (!res.success) toast.error(res.error);
      router.refresh();
    });
  }

  function abrir(n: Item) {
    if (n.leida) return;
    startTransition(async () => {
      await marcarNotificacionLeidaAction(n.id);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand-primary">Notificaciones</h1>
        <Button variant="outline" size="sm" disabled={pending || noLeidas === 0} onClick={marcarTodas}>
          <CheckCheck className="mr-1.5 size-4" />
          {pending ? 'Marcando…' : 'Marcar todas como leídas'}
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border bg-white py-16 text-muted-foreground">
          <Bell className="size-8" />
          <p className="text-sm">Aún no tienes notificaciones.</p>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border bg-white">
          {items.map((n) => {
            const contenido = (
              <div className="flex items-start gap-3 p-4">
                <span
                  className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.leida ? 'bg-transparent' : 'bg-brand-primary')}
                  aria-label={n.leida ? 'Leída' : 'No leída'}
                />
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm', n.leida ? 'text-muted-foreground' : 'font-semibold')}>{n.titulo}</p>
                  {n.mensaje && <p className="mt-0.5 truncate text-sm text-muted-foreground">{n.mensaje}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">{fechaFmt.format(new Date(n.createdAt))}</p>
                </div>
              </div>
            );
            return (
              <li key={n.id} className={cn(!n.leida && 'bg-brand-primary/5')}>
                {n.url ? (
                  <Link href={n.url} onClick={() => abrir(n)} className="block hover:bg-muted/50">
                    {contenido}
                  </Link>
                ) : (
                  <button type="button" onClick={() => abrir(n)} className="block w-full text-left hover:bg-muted/50">
                    {contenido}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
