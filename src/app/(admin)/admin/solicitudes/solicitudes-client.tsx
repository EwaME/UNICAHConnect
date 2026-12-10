'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Check, Copy, UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { SolicitudAcceso, EstadoSolicitud } from '@/lib/db/schema';
import { aprobarSolicitudAction, rechazarSolicitudAction } from './actions';
import { Paginacion } from '@/components/admin/paginacion';
import { usePaginacion } from '@/hooks/use-paginacion';

type Solicitud = Omit<SolicitudAcceso, 'createdAt' | 'revisadoEn'> & {
  createdAt: string;
  revisadoEn: string | null;
};

const ESTADOS: { valor: EstadoSolicitud | 'todas'; label: string }[] = [
  { valor: 'pendiente', label: 'Pendientes' },
  { valor: 'aprobada', label: 'Aprobadas' },
  { valor: 'rechazada', label: 'Rechazadas' },
  { valor: 'todas', label: 'Todas' },
];

const ESTADO_VARIANT: Record<EstadoSolicitud, 'default' | 'secondary' | 'destructive'> = {
  pendiente: 'secondary',
  aprobada: 'default',
  rechazada: 'destructive',
};

const fechaFmt = new Intl.DateTimeFormat('es-HN', { dateStyle: 'medium' });

export function SolicitudesClient({ solicitudes, puedeEditar }: { solicitudes: Solicitud[]; puedeEditar: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filtro, setFiltro] = useState<EstadoSolicitud | 'todas'>('pendiente');
  const [rechazando, setRechazando] = useState<Solicitud | null>(null);
  const [motivo, setMotivo] = useState('');
  const [credenciales, setCredenciales] = useState<{ correo: string; passwordTemporal: string } | null>(null);

  const filtradas = solicitudes.filter((s) => filtro === 'todas' || s.estado === filtro);
  const { visibles, controles } = usePaginacion(filtradas, filtro);
  const pendientes = solicitudes.filter((s) => s.estado === 'pendiente').length;

  function aprobar(s: Solicitud) {
    startTransition(async () => {
      const res = await aprobarSolicitudAction(s.id);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      setCredenciales(res.data);
      router.refresh();
    });
  }

  function rechazar() {
    if (!rechazando) return;
    const id = rechazando.id;
    startTransition(async () => {
      const res = await rechazarSolicitudAction(id, motivo);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success('Solicitud rechazada');
      setRechazando(null);
      setMotivo('');
      router.refresh();
    });
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success('Copiado');
    } catch {
      toast.error('No se pudo copiar');
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Solicitudes de acceso</h1>
        <p className="text-sm text-muted-foreground">
          Graduados sin correo institucional. {pendientes} pendiente{pendientes === 1 ? '' : 's'}.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {ESTADOS.map((e) => (
          <Button
            key={e.valor}
            size="sm"
            variant={filtro === e.valor ? 'default' : 'outline'}
            onClick={() => setFiltro(e.valor)}
          >
            {e.label}
          </Button>
        ))}
      </div>

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Solicitante</TableHead>
              <TableHead>Carrera</TableHead>
              <TableHead>Egreso</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              {puedeEditar && <TableHead className="text-right">Acciones</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  <UserPlus className="mx-auto mb-2 size-6" />
                  No hay solicitudes en esta vista.
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-medium">
                      {s.nombres} {s.apellidos}
                    </p>
                    <p className="text-xs text-muted-foreground">{s.correo}</p>
                    {s.telefono && <p className="text-xs text-muted-foreground">{s.telefono}</p>}
                    {s.mensaje && <p className="mt-1 max-w-xs text-xs italic text-muted-foreground">“{s.mensaje}”</p>}
                  </TableCell>
                  <TableCell className="text-sm">
                    {s.carrera}
                    {s.numeroCuenta && <p className="text-xs text-muted-foreground">Cuenta {s.numeroCuenta}</p>}
                  </TableCell>
                  <TableCell>{s.anioEgreso}</TableCell>
                  <TableCell className="text-sm">{fechaFmt.format(new Date(s.createdAt))}</TableCell>
                  <TableCell>
                    <Badge variant={ESTADO_VARIANT[s.estado]} className="capitalize">
                      {s.estado}
                    </Badge>
                    {s.motivoRechazo && <p className="mt-1 max-w-[12rem] text-xs text-muted-foreground">{s.motivoRechazo}</p>}
                  </TableCell>
                  {puedeEditar && (
                    <TableCell className="text-right">
                      {s.estado === 'pendiente' && (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" disabled={pending} onClick={() => aprobar(s)}>
                            <Check className="mr-1 size-4" /> Aprobar
                          </Button>
                          <Button size="sm" variant="outline" disabled={pending} onClick={() => setRechazando(s)}>
                            <X className="mr-1 size-4" /> Rechazar
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion {...controles} />

      <Dialog open={!!rechazando} onOpenChange={(o) => !o && setRechazando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rechazar solicitud</DialogTitle>
            <DialogDescription>
              {rechazando?.nombres} {rechazando?.apellidos} ({rechazando?.correo}). El motivo queda registrado.
            </DialogDescription>
          </DialogHeader>
          <Textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} placeholder="Motivo del rechazo" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRechazando(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={pending || motivo.trim().length < 3} onClick={rechazar}>
              {pending ? 'Rechazando…' : 'Rechazar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!credenciales} onOpenChange={(o) => !o && setCredenciales(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cuenta creada</DialogTitle>
            <DialogDescription>
              Entrega estas credenciales al graduado por un canal seguro. La contraseña no se vuelve a mostrar;
              pídele que la cambie al entrar.
            </DialogDescription>
          </DialogHeader>
          {credenciales && (
            <dl className="space-y-3 text-sm">
              {[
                ['Correo', credenciales.correo],
                ['Contraseña temporal', credenciales.passwordTemporal],
              ].map(([etiqueta, valor]) => (
                <div key={etiqueta} className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 p-3">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
                    <dd className={cn('truncate font-mono')}>{valor}</dd>
                  </div>
                  <Button size="icon" variant="ghost" aria-label={`Copiar ${etiqueta}`} onClick={() => copiar(valor)}>
                    <Copy className="size-4" />
                  </Button>
                </div>
              ))}
            </dl>
          )}
          <DialogFooter>
            <Button onClick={() => setCredenciales(null)}>Listo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
