import { Badge } from '@/components/ui/badge';
import { ESTADO_LABEL } from '@/lib/helpers/tutorias';
import type { EstadoSolicitudTutoria } from '@/lib/db/schema/tutorias';

const ESTILO: Record<EstadoSolicitudTutoria, string> = {
  pendiente: 'bg-amber-50 text-amber-700',
  aceptada: 'bg-blue-50 text-blue-700',
  completada: 'bg-emerald-50 text-emerald-700',
  rechazada: 'bg-red-50 text-red-700',
  cancelada: 'bg-muted text-muted-foreground',
};

export function EstadoBadge({ estado }: { estado: EstadoSolicitudTutoria }) {
  return (
    <Badge variant="secondary" className={ESTILO[estado]}>
      {ESTADO_LABEL[estado]}
    </Badge>
  );
}
