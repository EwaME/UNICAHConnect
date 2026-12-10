import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Calendar } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getUserPermissions, can } from '@/lib/rbac/get-user-permissions';
import {
  getEvents,
  getEventRegistration,
  countEventRegistrations,
  getRecommendedEvents,
} from '@/lib/db/queries/events';
import { EventCard } from '@/components/events/EventCard';
import { EventFilters } from '@/components/events/EventFilters';
import { Button } from '@/components/ui/button';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';

export const metadata: Metadata = { title: 'Eventos' };

type SearchParams = { category?: string; when?: string; search?: string };

export default async function EventosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { campusId } = await getCampusSeleccionado();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const permisos = user ? await getUserPermissions(user.id) : new Set<string>();
  const puedeCrear = can(permisos, 'eventos.create');

  const [eventos, recomendados] = await Promise.all([
    getEvents({
      status: 'published',
      category: params.category,
      search: params.search,
      upcoming: params.when !== 'all',
      campusId,
    }),
    user ? getRecommendedEvents(user.id, 4, campusId) : Promise.resolve([]),
  ]);

  const eventosConDatos = await Promise.all(
    eventos.map(async (evento) => {
      const [totalInscritos, miInscripcion] = await Promise.all([
        countEventRegistrations(evento.id),
        user ? getEventRegistration(evento.id, user.id) : null,
      ]);
      return { evento, totalInscritos, inscrito: !!miInscripcion };
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Eventos</h1>
          <p className="text-sm text-muted-foreground">Descubre y participa en los eventos del campus</p>
        </div>
        {puedeCrear && (
          <Button asChild>
            <Link href="/eventos/nuevo">
              <Plus className="mr-2 size-4" />
              Crear evento
            </Link>
          </Button>
        )}
      </div>

      <EventFilters />

      {recomendados.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Recomendados para ti</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recomendados.map((evento) => (
              <EventCard key={evento.id} evento={evento} />
            ))}
          </div>
        </div>
      )}

      {eventosConDatos.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center">
          <Calendar className="size-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No hay eventos por aquí todavía</p>
          <p className="text-sm text-muted-foreground">Vuelve pronto o ajusta los filtros de búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {eventosConDatos.map(({ evento, totalInscritos, inscrito }) => (
            <EventCard key={evento.id} evento={evento} totalInscritos={totalInscritos} inscrito={inscrito} />
          ))}
        </div>
      )}
    </div>
  );
}
