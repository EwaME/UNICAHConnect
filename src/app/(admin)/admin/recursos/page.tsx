import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarRecursosAdmin, contarRecursosAdmin } from '@/lib/db/queries/resources';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { EstadoModeracion } from '@/lib/db/schema';
import { RecursoAcciones } from './recursos-client';
import { Paginacion } from '@/components/admin/paginacion';
import { leerPagina } from '@/lib/helpers/paginacion';

export const metadata = { title: 'Recursos — Admin UNICAH Connect' };

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'short' });

const MODERACION: Record<EstadoModeracion, { label: string; variant: 'secondary' | 'outline' | 'destructive' }> = {
  aprobado: { label: 'Aprobado', variant: 'secondary' },
  pendiente: { label: 'Pendiente', variant: 'outline' },
  rechazado: { label: 'Rechazado', variant: 'destructive' },
};

export default async function RecursosAdminPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { permissions } = await requirePagePermission('recursos.view');
  const pagina = leerPagina((await searchParams).pagina);
  const [recursos, total] = await Promise.all([listarRecursosAdmin(pagina), contarRecursosAdmin()]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Recursos</h1>
        <p className="text-sm text-muted-foreground">
          {total} recursos. Los pendientes se aprueban en{' '}
          <Link href="/admin/moderacion" className="underline">
            Moderación
          </Link>
          .
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recurso</TableHead>
              <TableHead>Subido por</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Moderación</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recursos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  <Inbox className="mx-auto mb-2 size-6" />
                  Aún no hay recursos.
                </TableCell>
              </TableRow>
            ) : (
              recursos.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="max-w-sm text-sm">
                    <Link href={`/recursos/${r.id}`} target="_blank" className="hover:underline">
                      {r.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">{r.tipo === 'enlace' ? 'Video por enlace' : 'Archivo'}</p>
                  </TableCell>
                  <TableCell className="text-sm">{r.autorNombres ? `${r.autorNombres} ${r.autorApellidos}` : '—'}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(r.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant={MODERACION[r.estadoModeracion].variant}>{MODERACION[r.estadoModeracion].label}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.activo ? 'secondary' : 'destructive'}>{r.activo ? 'Activo' : 'Desactivado'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <RecursoAcciones
                      id={r.id}
                      activo={r.activo}
                      puedeActivar={permissions.has('recursos.edit')}
                      puedeDesactivar={permissions.has('recursos.deactivate')}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} total={total} ruta="/admin/recursos" />
    </div>
  );
}
