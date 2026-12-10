import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarPostsAdmin, contarPostsAdmin } from '@/lib/db/queries/posts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PublicacionAcciones } from './publicaciones-client';
import { Paginacion } from '@/components/admin/paginacion';
import { leerPagina } from '@/lib/helpers/paginacion';

export const metadata = { title: 'Publicaciones — Admin UNICAH Connect' };

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'short', timeStyle: 'short' });

export default async function PublicacionesAdminPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { permissions } = await requirePagePermission('publicaciones.view');
  const pagina = leerPagina((await searchParams).pagina);
  const [posts, total] = await Promise.all([listarPostsAdmin(pagina), contarPostsAdmin()]);
  const puedeRetirar = permissions.has('publicaciones.deactivate');
  const puedeRestaurar = permissions.has('publicaciones.edit');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Publicaciones</h1>
        <p className="text-sm text-muted-foreground">{total} publicaciones del feed, incluidas las retiradas.</p>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Publicación</TableHead>
              <TableHead>Autor</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  <Inbox className="mx-auto mb-2 size-6" />
                  Aún no hay publicaciones.
                </TableCell>
              </TableRow>
            ) : (
              posts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="max-w-sm text-sm">
                    {p.borrado ? (
                      <span className="line-clamp-2">{p.titulo ?? p.contenido}</span>
                    ) : (
                      <Link href={`/feed/${p.id}`} target="_blank" className="line-clamp-2 hover:underline">
                        {p.titulo ?? p.contenido}
                      </Link>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{p.autorNombres ? `${p.autorNombres} ${p.autorApellidos}` : '—'}</TableCell>
                  <TableCell className="text-sm">{p.categoria ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(p.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant={p.borrado ? 'destructive' : 'secondary'}>{p.borrado ? 'Retirada' : 'Visible'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <PublicacionAcciones
                      id={p.id}
                      borrado={p.borrado}
                      puedeRetirar={puedeRetirar}
                      puedeRestaurar={puedeRestaurar}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} total={total} ruta="/admin/publicaciones" />
    </div>
  );
}
