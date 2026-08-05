import Link from 'next/link';
import { Calendar, MapPin, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EventRegisterButton } from '@/components/events/EventRegisterButton';
import type { Event } from '@/lib/db/queries/events';

const CATEGORIA_COLOR: Record<string, string> = {
  Académico: 'bg-blue-50 text-blue-700',
  Social: 'bg-pink-50 text-pink-700',
  Institucional: 'bg-amber-50 text-amber-700',
  Taller: 'bg-emerald-50 text-emerald-700',
  Deportivo: 'bg-purple-50 text-purple-700',
};

type Props = {
  evento: Event;
  inscrito?: boolean;
  totalInscritos?: number;
};

export function EventCard({ evento, inscrito = false, totalInscritos = 0 }: Props) {
  const lleno = evento.capacity !== null && totalInscritos >= evento.capacity;
  const fecha = new Date(evento.startAt).toLocaleDateString('es-HN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <Link href={`/eventos/${evento.id}`} className="block h-40 w-full overflow-hidden bg-muted">
        {evento.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={evento.imageUrl} alt={evento.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Calendar className="size-8 text-muted-foreground/40" />
          </div>
        )}
      </Link>
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          {evento.category && (
            <Badge variant="secondary" className={CATEGORIA_COLOR[evento.category] ?? ''}>
              {evento.category}
            </Badge>
          )}
          {evento.status === 'cancelled' && <Badge variant="destructive">Cancelado</Badge>}
        </div>

        <Link href={`/eventos/${evento.id}`}>
          <h3 className="font-semibold leading-snug hover:underline">{evento.title}</h3>
        </Link>

        <div className="mt-auto space-y-1.5 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <Calendar className="size-4 shrink-0" />
            {fecha}
          </p>
          {evento.location && (
            <p className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0" />
              {evento.location}
            </p>
          )}
          {evento.capacity !== null && (
            <p className="flex items-center gap-2">
              <Users className="size-4 shrink-0" />
              {totalInscritos}/{evento.capacity} inscritos
            </p>
          )}
        </div>

        {evento.status === 'published' && (
          <EventRegisterButton eventId={evento.id} inscrito={inscrito} lleno={lleno} size="sm" />
        )}
      </CardContent>
    </Card>
  );
}
