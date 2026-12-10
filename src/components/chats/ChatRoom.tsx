'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, Send } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ReportButton } from '@/components/moderacion/ReportButton';
import { createClient } from '@/lib/supabase/client';
import { formatRelativeTime } from '@/lib/format-date';
import { enviarMensajeAction } from '@/app/(private)/chats/actions';
import type { MensajeSala } from '@/lib/db/queries/chats';

interface Props {
  asignaturaId: string;
  mensajes: MensajeSala[];
  currentUserId: string;
}

export function ChatRoom({ asignaturaId, mensajes, currentUserId }: Props) {
  const router = useRouter();
  const [texto, setTexto] = useState('');
  const [isPending, startTransition] = useTransition();
  const finRef = useRef<HTMLDivElement>(null);

  // Realtime solo avisa que hay un mensaje nuevo; los datos (con nombre del autor)
  // se vuelven a pedir al servidor, que es quien aplica los filtros.
  useEffect(() => {
    const supabase = createClient();
    const canal = supabase
      .channel(`chat-${asignaturaId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensajes_chat', filter: `asignatura_id=eq.${asignaturaId}` },
        () => router.refresh()
      )
      .subscribe((estado) => {
        if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') console.warn('Chat en vivo no disponible:', estado);
      });
    // shortcut: respaldo cada 15 s por si Realtime falla; quitarlo cuando Realtime esté confirmado.
    const respaldo = setInterval(() => router.refresh(), 15000);
    return () => {
      clearInterval(respaldo);
      supabase.removeChannel(canal);
    };
  }, [asignaturaId, router]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'end' });
  }, [mensajes.length]);

  function enviar() {
    if (!texto.trim() || isPending) return;
    startTransition(async () => {
      const res = await enviarMensajeAction({ asignaturaId, contenido: texto });
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      setTexto('');
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col rounded-2xl border bg-card">
      <div className="h-[55vh] space-y-3 overflow-y-auto p-4" aria-live="polite" aria-label="Mensajes de la sala">
        {mensajes.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Aún no hay mensajes. Inicia la conversación.</p>
        ) : (
          mensajes.map((m) => {
            const nombre = m.autorNombres ? `${m.autorNombres} ${m.autorApellidos}` : 'Usuario UNICAH';
            const propio = m.autorId === currentUserId;
            return (
              <div key={m.id} className="flex items-start gap-3">
                <Avatar className="size-8">
                  <AvatarImage src={m.autorAvatarUrl ?? undefined} alt="" />
                  <AvatarFallback className="bg-brand-primary text-xs text-white">
                    {nombre.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold">{propio ? 'Tú' : nombre}</span>
                    <span className="text-muted-foreground">{formatRelativeTime(m.createdAt)}</span>
                    {!propio && <ReportButton tipo="mensaje" objetoId={m.id} compacto />}
                  </div>
                  <p className="whitespace-pre-line break-words text-sm">{m.contenido}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={finRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
        className="flex items-end gap-2 border-t p-3">
        <Textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              enviar();
            }
          }}
          placeholder="Escribe un mensaje respetuoso..."
          rows={2}
          maxLength={1000}
          aria-label="Mensaje"
          className="resize-none"
        />
        <Button type="submit" disabled={isPending || !texto.trim()} aria-label="Enviar mensaje">
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </Button>
      </form>
    </div>
  );
}
