'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Ban, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cancelarEventoAction } from '@/app/(private)/eventos/actions';

export function CancelEventButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm('¿Cancelar este evento? Los inscritos verán el evento como cancelado.')) return;

    startTransition(async () => {
      const result = await cancelarEventoAction(eventId);
      if (result.success) {
        toast.success('Evento cancelado');
        router.refresh();
      } else {
        toast.error(result.error ?? 'Ocurrió un error');
      }
    });
  }

  return (
    <Button variant="destructive" size="sm" disabled={isPending} onClick={handleClick}>
      {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Ban className="mr-2 size-4" />}
      Cancelar evento
    </Button>
  );
}
