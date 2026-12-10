'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2, MapPin } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { seleccionarCampusAction } from '@/lib/actions/campus';
import { CAMPUS_TODOS } from '@/lib/validations/catalogos';
import { cn } from '@/lib/utils';

type Props = {
  campus: { id: string; nombre: string }[];
  valor: string;
  className?: string;
};

export function CampusSelector({ campus, valor, className }: Props) {
  const [isPending, startTransition] = useTransition();

  if (campus.length === 0) return null;

  function cambiar(nuevo: string) {
    startTransition(async () => {
      const result = await seleccionarCampusAction(nuevo);
      if (!result.success) toast.error(result.error);
    });
  }

  return (
    <Select value={valor} onValueChange={cambiar} disabled={isPending}>
      <SelectTrigger
        className={cn('h-9 gap-1.5', className)}
        aria-label="Campus del contenido que se muestra"
        title="Filtra el contenido por campus. No cambia el campus de tu perfil."
      >
        {isPending ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : (
          <MapPin className="size-4 shrink-0 text-brand-primary" />
        )}
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value={CAMPUS_TODOS}>Todos los campus</SelectItem>
        {campus.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.nombre}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
