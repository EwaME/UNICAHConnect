'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { desactivarRecursoAction } from '@/app/(private)/recursos/actions';

export function DeactivateResourceButton({ resourceId }: { resourceId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!confirm('¿Eliminar este recurso? Dejará de ser visible para los demás.')) return;

    startTransition(async () => {
      const result = await desactivarRecursoAction(resourceId);
      if (result.success) {
        toast.success('Recurso eliminado');
        router.push('/recursos');
        router.refresh();
      } else {
        toast.error(result.error ?? 'Ocurrió un error');
      }
    });
  }

  return (
    <Button variant="destructive" size="sm" disabled={isPending} onClick={handleClick}>
      {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
      Eliminar
    </Button>
  );
}
