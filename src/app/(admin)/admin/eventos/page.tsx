import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarEventosAdmin, contarEventosAdmin } from '@/lib/db/queries/events';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CancelEventButton } from '@/components/events/CancelEventButton';
import { Paginacion } from '@/components/admin/paginacion';
import { leerPagina } from '@/lib/helpers/paginacion';

export const metadata = { title: 'Eventos — Admin UNICAH Connect' };

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium', timeStyle: 'short' });

const ESTADO = {
  published: { label: 'Publicado', variant: 'secondary' },
  draft: { label: 'Borrador', variant: 'outline' },
  cancelled: { label: 'Cancelado', variant: 'destructive' },
} as const;

export default async function EventosAdminPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { permissions } = await requirePagePermission('eventos.view');
  const pagina = leerPagina((await searchParams).pagina);
  const [eventos, total] = await Promise.all([listarEventosAdmin(pagina), contarEventosAdmin()]);
  const puedeCancelar = permissions.has('eventos.deactivate');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Eventos</h1>
        <p className="text-sm text-muted-foreground">
          {total} eventos. Para crear o editar, usa{' '}
          <Link href="/eventos" className="underline">
            Eventos
          </Link>{' '}
          en el portal.
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Evento</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Lugar</TableHead>
              <TableHead>Creado por</TableHead>
              <TableHead>Estado</TableHead>
              {puedeCancelar && <TableHead className="text-right">Acciones</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {eventos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={puedeCancelar ? 6 : 5} className="py-10 text-center text-muted-foreground">
                  <Inbox className="mx-auto mb-2 size-6" />
                  Aún no hay eventos.
                </TableCell>
              </TableRow>
            ) : (
              eventos.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="max-w-xs text-sm">
                    <Link href={`/eventos/${e.id}`} target="_blank" className="hover:underline">
                      {e.title}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(e.startAt)}</TableCell>
                  <TableCell className="text-sm">{e.location ?? '—'}</TableCell>
                  <TableCell className="text-sm">{e.creadorNombres ? `${e.creadorNombres} ${e.creadorApellidos}` : '—'}</TableCell>
                  <TableCell>
                    <Badge variant={ESTADO[e.status].variant}>{ESTADO[e.status].label}</Badge>
                  </TableCell>
                  {puedeCancelar && (
                    <TableCell className="text-right">
                      {e.status !== 'cancelled' && <CancelEventButton eventId={e.id} />}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} total={total} ruta="/admin/eventos" />
    </div>
  );
}
