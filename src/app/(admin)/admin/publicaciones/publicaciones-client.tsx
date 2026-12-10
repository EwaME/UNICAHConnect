'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { EyeOff, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MotivoDialog } from '@/components/moderacion/MotivoDialog';
import { restaurarPublicacionAction, retirarPublicacionAction } from './actions';

interface Props {
  id: string;
  borrado: boolean;
  puedeRetirar: boolean;
  puedeRestaurar: boolean;
}

export function PublicacionAcciones({ id, borrado, puedeRetirar, puedeRestaurar }: Props) {
  const [isPending, startTransition] = useTransition();

  if (borrado) {
    if (!puedeRestaurar) return null;
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const res = await restaurarPublicacionAction(id);
            if (res.success) toast.success('Publicación restaurada');
            else toast.error(res.error);
          })
        }
      >
        {isPending ? <Loader2 className="mr-1 size-4 animate-spin" /> : <RotateCcw className="mr-1 size-4" />}
        Restaurar
      </Button>
    );
  }

  if (!puedeRetirar) return null;
  return (
    <MotivoDialog
      trigger={
        <Button size="sm" variant="destructive">
          <EyeOff className="mr-1 size-4" /> Retirar
        </Button>
      }
      titulo="Retirar publicación"
      descripcion="Dejará de verse en el feed y se avisará a su autor con este motivo."
      confirmar="Retirar"
      exito="Publicación retirada"
      onConfirm={(motivo) => retirarPublicacionAction(id, motivo)}
    />
  );
}
