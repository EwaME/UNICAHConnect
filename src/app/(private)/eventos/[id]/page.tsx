import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Calendar, MapPin, Users, Pencil } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import {
  getEventById,
  countEventRegistrations,
  getEventRegistration,
  getRegistrationsForEvent,
} from '@/lib/db/queries/events';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EventRegisterButton } from '@/components/events/EventRegisterButton';
import { CancelEventButton } from '@/components/events/CancelEventButton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const evento = await getEventById(id);
  return { title: evento?.title ?? 'Evento' };
}

export default async function EventoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const evento = await getEventById(id);
  if (!evento) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const permisos = user ? await getUserPermissions(user.id) : new Set<string>();
  const puedeEditar = can(permisos, 'eventos.edit');
  const puedeCancelar = can(permisos, 'eventos.deactivate');

  const [totalInscritos, miInscripcion, organizador] = await Promise.all([
    countEventRegistrations(id),
    user ? getEventRegistration(id, user.id) : null,
    getPerfilById(evento.createdBy),
  ]);

  const registrantes = puedeEditar || puedeCancelar ? await getRegistrationsForEvent(id) : [];
  const lleno = evento.capacity !== null && totalInscritos >= evento.capacity;

  const fecha = new Date(evento.startAt).toLocaleDateString('es-HN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="h-56 w-full overflow-hidden rounded-xl bg-muted sm:h-72">
        {evento.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={evento.imageUrl} alt={evento.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Calendar className="size-12 text-muted-foreground/40" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {evento.category && <Badge variant="secondary">{evento.category}</Badge>}
            {evento.status === 'cancelled' && <Badge variant="destructive">Cancelado</Badge>}
            {evento.status === 'draft' && <Badge variant="outline">Borrador</Badge>}
          </div>
          <h1 className="text-3xl font-bold">{evento.title}</h1>
          {organizador && (
            <p className="text-sm text-muted-foreground">
              Organizado por {organizador.nombres} {organizador.apellidos}
            </p>
          )}
        </div>

        {(puedeEditar || puedeCancelar) && (
          <div className="flex gap-2">
            {puedeEditar && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/eventos/${id}/editar`}>
                  <Pencil className="mr-2 size-4" />
                  Editar
                </Link>
              </Button>
            )}
            {puedeCancelar && evento.status !== 'cancelled' && <CancelEventButton eventId={id} />}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Calendar className="size-5 text-muted-foreground" />
            <span className="text-sm capitalize">{fecha}</span>
          </CardContent>
        </Card>
        {evento.location && (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <MapPin className="size-5 text-muted-foreground" />
              <span className="text-sm">{evento.location}</span>
            </CardContent>
          </Card>
        )}
        {evento.capacity !== null && (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <Users className="size-5 text-muted-foreground" />
              <span className="text-sm">
                {totalInscritos}/{evento.capacity} inscritos
              </span>
            </CardContent>
          </Card>
        )}
      </div>

      {evento.description && (
        <div className="space-y-2">
          <h2 className="font-semibold">Descripción</h2>
          <p className="whitespace-pre-line text-sm text-muted-foreground">{evento.description}</p>
        </div>
      )}

      {evento.status === 'published' && (
        <EventRegisterButton eventId={id} inscrito={!!miInscripcion} lleno={lleno} />
      )}

      {(puedeEditar || puedeCancelar) && registrantes.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold">Inscritos ({registrantes.length})</h2>
          <div className="divide-y rounded-lg border">
            {registrantes.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-4 py-2 text-sm">
                <span>
                  {r.nombres} {r.apellidos}
                </span>
                <span className="text-muted-foreground">{r.correoInstitucional}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
