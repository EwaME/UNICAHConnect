'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2, Power, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { activarRecursoAdminAction, desactivarRecursoAdminAction } from './actions';

interface Props {
  id: string;
  activo: boolean;
  puedeActivar: boolean;
  puedeDesactivar: boolean;
}

export function RecursoAcciones({ id, activo, puedeActivar, puedeDesactivar }: Props) {
  const [isPending, startTransition] = useTransition();
  if (activo ? !puedeDesactivar : !puedeActivar) return null;

  function handleClick() {
    if (activo && !confirm('¿Desactivar este recurso? Dejará de ser visible para todos.')) return;
    startTransition(async () => {
      const res = activo ? await desactivarRecursoAdminAction(id) : await activarRecursoAdminAction(id);
      if (res.success) toast.success(activo ? 'Recurso desactivado' : 'Recurso activado');
      else toast.error(res.error);
    });
  }

  const Icon = isPending ? Loader2 : activo ? PowerOff : Power;
  return (
    <Button size="sm" variant={activo ? 'destructive' : 'outline'} disabled={isPending} onClick={handleClick}>
      <Icon className={`mr-1 size-4 ${isPending ? 'animate-spin' : ''}`} />
      {activo ? 'Desactivar' : 'Activar'}
    </Button>
  );
}
