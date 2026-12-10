'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Check, EyeOff, Flag, Inbox, Loader2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MotivoDialog } from '@/components/moderacion/MotivoDialog';
import type { DenunciaPendiente, RecursoPendiente } from '@/lib/db/queries/moderacion';
import type { TipoDenuncia } from '@/lib/db/schema';
import {
  aprobarRecursoAction,
  descartarDenunciaAction,
  rechazarRecursoAction,
  retirarContenidoAction,
} from './actions';
import { Paginacion } from '@/components/admin/paginacion';
import { usePaginacion } from '@/hooks/use-paginacion';

const TIPO_LABEL: Record<TipoDenuncia, string> = {
  publicacion: 'Publicación',
  comentario: 'Comentario',
  recurso: 'Recurso',
  perfil: 'Perfil de tutor',
  mensaje: 'Mensaje de chat',
};

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'short', timeStyle: 'short' });

interface Props {
  denuncias: DenunciaPendiente[];
  recursos: RecursoPendiente[];
  puedeEditar: boolean;
}

function Vacio({ texto, columnas }: { texto: string; columnas: number }) {
  return (
    <TableRow>
      <TableCell colSpan={columnas} className="py-10 text-center text-muted-foreground">
        <Inbox className="mx-auto mb-2 size-6" />
        {texto}
      </TableCell>
    </TableRow>
  );
}

function AprobarButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const res = await aprobarRecursoAction(id);
          if (res.success) toast.success('Recurso aprobado');
          else toast.error(res.error);
        })
      }
    >
      {isPending ? <Loader2 className="mr-1 size-4 animate-spin" /> : <Check className="mr-1 size-4" />}
      Aprobar
    </Button>
  );
}

export function ModeracionClient({ denuncias, recursos, puedeEditar }: Props) {
  const paginaDenuncias = usePaginacion(denuncias);
  const paginaRecursos = usePaginacion(recursos);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Moderación</h1>
        <p className="text-sm text-muted-foreground">
          Denuncias pendientes y recursos que esperan aprobación. Cada decisión queda en auditoría.
        </p>
      </div>

      <section className="space-y-3" aria-labelledby="titulo-denuncias">
        <h2 id="titulo-denuncias" className="flex items-center gap-2 text-lg font-semibold">
          <Flag className="size-5" /> Denuncias pendientes ({denuncias.length})
        </h2>
        <div className="overflow-x-auto rounded-lg border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Contenido</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Denunciante</TableHead>
                <TableHead>Fecha</TableHead>
                {puedeEditar && <TableHead className="text-right">Acciones</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {denuncias.length === 0 ? (
                <Vacio texto="No hay denuncias pendientes." columnas={puedeEditar ? 6 : 5} />
              ) : (
                paginaDenuncias.visibles.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <Badge variant="secondary">{TIPO_LABEL[d.tipo]}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs text-sm">
                      {d.url ? (
                        <Link href={d.url} target="_blank" className="line-clamp-2 underline-offset-2 hover:underline">
                          {d.resumen}
                        </Link>
                      ) : (
                        <span className="line-clamp-2">{d.resumen}</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs text-sm">
                      <p className="line-clamp-3">{d.motivo}</p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {d.denuncianteNombre ? `${d.denuncianteNombre} ${d.denuncianteApellido}` : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(d.createdAt)}</TableCell>
                    {puedeEditar && (
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <MotivoDialog
                            trigger={
                              <Button size="sm" variant="destructive">
                                <EyeOff className="mr-1 size-4" /> Retirar
                              </Button>
                            }
                            titulo="Retirar contenido"
                            descripcion="El contenido dejará de ser visible y se avisará a su autor con este motivo."
                            confirmar="Retirar"
                            exito="Contenido retirado"
                            onConfirm={(motivo) => retirarContenidoAction(d.id, motivo)}
                          />
                          <MotivoDialog
                            trigger={
                              <Button size="sm" variant="outline">
                                <X className="mr-1 size-4" /> Descartar
                              </Button>
                            }
                            titulo="Descartar denuncia"
                            descripcion="El contenido sigue visible. Explica por qué no incumple las normas."
                            confirmar="Descartar"
                            exito="Denuncia descartada"
                            onConfirm={(motivo) => descartarDenunciaAction(d.id, motivo)}
                          />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <Paginacion {...paginaDenuncias.controles} />
      </section>

      <section className="space-y-3" aria-labelledby="titulo-recursos">
        <h2 id="titulo-recursos" className="text-lg font-semibold">
          Recursos por aprobar ({recursos.length})
        </h2>
        <div className="overflow-x-auto rounded-lg border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recurso</TableHead>
                <TableHead>Subido por</TableHead>
                <TableHead>Fecha</TableHead>
                {puedeEditar && <TableHead className="text-right">Acciones</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {recursos.length === 0 ? (
                <Vacio texto="No hay recursos esperando aprobación." columnas={puedeEditar ? 4 : 3} />
              ) : (
                paginaRecursos.visibles.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="max-w-sm text-sm">
                      <Link href={`/recursos/${r.id}`} target="_blank" className="hover:underline">
                        {r.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">{r.tipo === 'enlace' ? 'Video por enlace' : 'Archivo'}</p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.autorNombres ? `${r.autorNombres} ${r.autorApellidos}` : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{fechaFmt.format(r.createdAt)}</TableCell>
                    {puedeEditar && (
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <AprobarButton id={r.id} />
                          <MotivoDialog
                            trigger={
                              <Button size="sm" variant="outline">
                                <X className="mr-1 size-4" /> Rechazar
                              </Button>
                            }
                            titulo="Rechazar recurso"
                            descripcion="Se avisará a quien lo subió con este motivo."
                            confirmar="Rechazar"
                            exito="Recurso rechazado"
                            onConfirm={(motivo) => rechazarRecursoAction(r.id, motivo)}
                          />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <Paginacion {...paginaRecursos.controles} />
      </section>
    </div>
  );
}
