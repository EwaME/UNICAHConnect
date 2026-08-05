'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { inscribirseEventoAction, cancelarInscripcionAction } from '@/app/(private)/eventos/actions';

type Props = {
  eventId: string;
  inscrito: boolean;
  lleno: boolean;
  size?: 'sm' | 'default';
};

export function EventRegisterButton({ eventId, inscrito, lleno, size = 'default' }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = inscrito
        ? await cancelarInscripcionAction(eventId)
        : await inscribirseEventoAction(eventId);

      if (result.success) {
        toast.success(inscrito ? 'Inscripción cancelada' : '¡Te inscribiste al evento!');
        router.refresh();
      } else {
        toast.error(result.error ?? 'Ocurrió un error');
      }
    });
  }

  return (
    <Button
      size={size}
      variant={inscrito ? 'outline' : 'default'}
      disabled={isPending || (!inscrito && lleno)}
      onClick={handleClick}
    >
      {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
      {inscrito ? 'Cancelar inscripción' : lleno ? 'Cupo lleno' : 'Inscribirme'}
    </Button>
  );
}
