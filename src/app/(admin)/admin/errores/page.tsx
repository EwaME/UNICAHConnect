import { AlertTriangle } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarErrores, contarErrores, purgarErroresAntiguos } from '@/lib/db/queries/errores';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Paginacion } from '@/components/admin/paginacion';
import { leerPagina } from '@/lib/helpers/paginacion';

export const metadata = { title: 'Errores — Admin UNICAH Connect' };

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'short', timeStyle: 'medium' });

export default async function ErroresPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  await requirePagePermission('errores.view');
  // Retencion de 30 dias: se limpia al consultar, sin necesidad de un cron.
  await purgarErroresAntiguos(30).catch(() => undefined);
  const pagina = leerPagina((await searchParams).pagina);
  const [errores, total] = await Promise.all([listarErrores(pagina), contarErrores()]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Errores de la aplicación</h1>
        <p className="text-sm text-muted-foreground">
          {total} errores no controlados del servidor (se conservan 30 días).
        </p>
      </div>
      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Ruta</TableHead>
              <TableHead>Mensaje</TableHead>
              <TableHead>Código</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {errores.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                  <AlertTriangle className="mx-auto mb-2 size-6" />
                  Sin errores registrados.
                </TableCell>
              </TableRow>
            ) : (
              errores.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(e.createdAt)}</TableCell>
                  <TableCell className="text-xs">
                    <span className="font-mono">{e.metodo} {e.ruta}</span>
                    <p className="text-muted-foreground">{e.origen}</p>
                  </TableCell>
                  <TableCell className="max-w-md text-sm">
                    <p className="line-clamp-2">{e.mensaje}</p>
                    {e.stack && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs text-muted-foreground">Stack</summary>
                        <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap text-[11px]">{e.stack}</pre>
                      </details>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{e.digest ?? '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} total={total} ruta="/admin/errores" />
    </div>
  );
}
