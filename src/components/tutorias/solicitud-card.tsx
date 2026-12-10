'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Calendar, Loader2, Mail, MapPin, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EstadoBadge } from '@/components/tutorias/estado-badge';
import { EstrellasFijas } from '@/components/tutorias/estrellas';
import { accionesDisponibles, type AccionSolicitud, type ParteSolicitud } from '@/lib/helpers/tutorias';
import { responderSolicitudAction, valorarTutoriaAction } from '@/app/(private)/tutorias/actions';
import { cn } from '@/lib/utils';
import type { EstadoSolicitudTutoria } from '@/lib/db/schema/tutorias';

export type SolicitudVista = {
  id: string;
  tutorId: string;
  asignatura: string;
  /** Ya formateada en el servidor (ver formatFechaHora). */
  fechaTexto: string;
  lugar: string;
  nota: string | null;
  estado: EstadoSolicitudTutoria;
  motivo: string | null;
  otraParte: { id: string; nombres: string; apellidos: string; avatarUrl: string | null; correo: string };
  valoracion: { puntuacion: number | null; comentario: string | null } | null;
};

const BOTON: Record<AccionSolicitud, { label: string; variant: 'default' | 'outline' | 'destructive' }> = {
  aceptar: { label: 'Aceptar', variant: 'default' },
  completar: { label: 'Marcar como completada', variant: 'default' },
  rechazar: { label: 'Rechazar', variant: 'destructive' },
  cancelar: { label: 'Cancelar', variant: 'outline' },
};

// Rechazar y cancelar piden un motivo para que la otra parte sepa por que.
const PIDE_MOTIVO: AccionSolicitud[] = ['rechazar', 'cancelar'];

export function SolicitudCard({ solicitud, parte }: { solicitud: SolicitudVista; parte: ParteSolicitud }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [accionConMotivo, setAccionConMotivo] = useState<AccionSolicitud | null>(null);
  const [motivo, setMotivo] = useState('');
  const [valorando, setValorando] = useState(false);

  const acciones = accionesDisponibles(solicitud.estado, parte);
  const otra = solicitud.otraParte;
  const yaValorada = solicitud.valoracion?.puntuacion != null;
  const puedeValorar = parte === 'estudiante' && solicitud.estado === 'completada' && !yaValorada;

  function ejecutar(accion: AccionSolicitud, motivoTexto?: string) {
    startTransition(async () => {
      const result = await responderSolicitudAction({ solicitudId: solicitud.id, accion, motivo: motivoTexto });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success('Solicitud actualizada');
      setAccionConMotivo(null);
      setMotivo('');
      router.refresh();
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarImage src={otra.avatarUrl ?? undefined} alt="" />
              <AvatarFallback className="bg-brand-primary text-xs text-white">
                {`${otra.nombres[0] ?? ''}${otra.apellidos[0] ?? ''}`.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">
                {parte === 'estudiante' ? (
                  <Link href={`/tutorias/${solicitud.tutorId}`} className="hover:underline">
                    {otra.nombres} {otra.apellidos}
                  </Link>
                ) : (
                  `${otra.nombres} ${otra.apellidos}`
                )}
              </p>
              <p className="text-sm text-muted-foreground">{solicitud.asignatura}</p>
            </div>
          </div>
          <EstadoBadge estado={solicitud.estado} />
        </div>

        <div className="space-y-1 text-sm text-muted-foreground">
          <p className="flex items-center gap-2 capitalize">
            <Calendar className="size-4 shrink-0" />
            {solicitud.fechaTexto}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0" />
            {solicitud.lugar}
          </p>
          {/* El correo institucional solo se comparte una vez aceptada, para coordinar sin chat privado. */}
          {solicitud.estado === 'aceptada' && (
            <p className="flex items-center gap-2">
              <Mail className="size-4 shrink-0" />
              <a href={`mailto:${otra.correo}`} className="hover:underline">
                {otra.correo}
              </a>
            </p>
          )}
        </div>

        {solicitud.nota && (
          <p className="rounded-md bg-muted px-3 py-2 text-sm">
            <span className="font-medium">Nota: </span>
            {solicitud.nota}
          </p>
        )}
        {solicitud.motivo && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            <span className="font-medium">Motivo: </span>
            {solicitud.motivo}
          </p>
        )}

        {yaValorada && solicitud.valoracion && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">{parte === 'tutor' ? 'Te valoró:' : 'Tu valoración:'}</span>
            <EstrellasFijas valor={solicitud.valoracion.puntuacion!} />
            {solicitud.valoracion.comentario && (
              <span className="text-muted-foreground">“{solicitud.valoracion.comentario}”</span>
            )}
          </div>
        )}

        {(acciones.length > 0 || puedeValorar) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {acciones.map((accion) => (
              <Button
                key={accion}
                size="sm"
                variant={BOTON[accion].variant}
                disabled={pending}
                onClick={() => (PIDE_MOTIVO.includes(accion) ? setAccionConMotivo(accion) : ejecutar(accion))}
              >
                {pending && !PIDE_MOTIVO.includes(accion) && <Loader2 className="mr-1 size-3.5 animate-spin" />}
                {BOTON[accion].label}
              </Button>
            ))}
            {puedeValorar && (
              <Button size="sm" onClick={() => setValorando(true)}>
                <Star className="mr-1 size-3.5" />
                Valorar tutoría
              </Button>
            )}
          </div>
        )}
      </CardContent>

      <Dialog open={accionConMotivo !== null} onOpenChange={(o) => !o && setAccionConMotivo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{accionConMotivo === 'rechazar' ? 'Rechazar solicitud' : 'Cancelar tutoría'}</DialogTitle>
            <DialogDescription>
              {otra.nombres} verá este motivo. Es opcional, pero ayuda a reprogramar.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor={`motivo-${solicitud.id}`}>Motivo</Label>
            <Textarea
              id={`motivo-${solicitud.id}`}
              rows={3}
              maxLength={500}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej.: Ese día tengo examen, ¿podemos el jueves?"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAccionConMotivo(null)} disabled={pending}>
              Volver
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => accionConMotivo && ejecutar(accionConMotivo, motivo.trim())}
            >
              {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
              Confirmar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {puedeValorar && (
        <ValorarDialog
          open={valorando}
          onOpenChange={setValorando}
          solicitudId={solicitud.id}
          nombreTutor={otra.nombres}
        />
      )}
    </Card>
  );
}

function ValorarDialog({
  open,
  onOpenChange,
  solicitudId,
  nombreTutor,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  solicitudId: string;
  nombreTutor: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [puntuacion, setPuntuacion] = useState(0);
  const [hover, setHover] = useState(0);
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState<string | null>(null);

  function enviar() {
    if (puntuacion < 1) {
      setError('Elige de 1 a 5 estrellas');
      return;
    }
    startTransition(async () => {
      const result = await valorarTutoriaAction({ solicitudId, puntuacion, comentario: comentario.trim() });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success('¡Gracias por tu valoración!');
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Valorar tutoría</DialogTitle>
          <DialogDescription>¿Cómo te fue con {nombreTutor}? Tu valoración será pública.</DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <div className="flex gap-1" role="radiogroup" aria-label="Puntuación" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={puntuacion === n}
                aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                onMouseEnter={() => setHover(n)}
                onClick={() => {
                  setPuntuacion(n);
                  setError(null);
                }}
                className="rounded p-0.5 focus-visible:outline-2 focus-visible:outline-brand-primary"
              >
                <Star
                  className={cn(
                    'size-8 transition-colors',
                    n <= (hover || puntuacion) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'
                  )}
                />
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`comentario-${solicitudId}`}>Comentario (opcional)</Label>
          <Textarea
            id={`comentario-${solicitudId}`}
            rows={3}
            maxLength={1000}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={enviar} disabled={pending}>
            {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Enviar valoración
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
