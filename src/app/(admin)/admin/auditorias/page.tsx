import { History } from 'lucide-react';
import { requirePagePermission } from '@/lib/rbac/require-page-permission';
import { listarAuditorias, contarAuditorias } from '@/lib/db/queries/auditorias';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Paginacion } from '@/components/admin/paginacion';
import { leerPagina } from '@/lib/helpers/paginacion';

export const metadata = { title: 'Auditorías — Admin UNICAH Connect' };

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'short', timeStyle: 'medium' });

const json = (valor: unknown) => (valor == null ? '—' : JSON.stringify(valor, null, 1));

// Solo lectura por diseño (RULES.md §4): no hay acciones de crear ni editar.
export default async function AuditoriasPage({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  await requirePagePermission('auditorias.view');
  const pagina = leerPagina((await searchParams).pagina);
  const [registros, total] = await Promise.all([listarAuditorias(pagina), contarAuditorias()]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Auditorías</h1>
        <p className="text-sm text-muted-foreground">{total} acciones registradas en la plataforma.</p>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Registro</TableHead>
              <TableHead>Cambios</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {registros.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  <History className="mx-auto mb-2 size-6" />
                  Aún no hay acciones registradas.
                </TableCell>
              </TableRow>
            ) : (
              registros.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(r.createdAt)}</TableCell>
                  <TableCell className="text-sm">{r.usuarioNombres ? `${r.usuarioNombres} ${r.usuarioApellidos}` : '—'}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      {r.accion}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs text-sm">
                    <p className="line-clamp-2">{r.entidad ?? r.registroId}</p>
                    <p className="font-mono text-xs text-muted-foreground">{r.tabla}</p>
                  </TableCell>
                  <TableCell className="text-xs">
                    <details>
                      <summary className="cursor-pointer text-muted-foreground">Ver</summary>
                      <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap">
                        Antes: {json(r.antes)}
                        {'\n'}Después: {json(r.despues)}
                      </pre>
                    </details>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion pagina={pagina} total={total} ruta="/admin/auditorias" />
    </div>
  );
}
