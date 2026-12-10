'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { solicitudTutoriaSchema } from '@/lib/validations/tutorias';
import { solicitarTutoriaAction } from '@/app/(private)/tutorias/actions';

type Props = { tutorId: string; nombreTutor: string; asignaturas: { id: string; nombre: string }[] };

type FormInput = z.input<typeof solicitudTutoriaSchema>;
type FormOutput = z.output<typeof solicitudTutoriaSchema>;

export function SolicitarTutoriaDialog({ tutorId, nombreTutor, asignaturas }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(solicitudTutoriaSchema),
    defaultValues: {
      tutorId,
      asignaturaId: asignaturas.length === 1 ? asignaturas[0].id : '',
      lugar: '',
      nota: '',
    },
  });

  async function onSubmit(data: FormOutput) {
    setSaving(true);
    const result = await solicitarTutoriaAction({ ...data, fechaPropuesta: data.fechaPropuesta.toISOString() });
    setSaving(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success('Solicitud enviada. Te avisaremos cuando el tutor responda.', {
      action: { label: 'Ver', onClick: () => router.push('/tutorias/solicitudes') },
    });
    reset();
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg">
          <Send className="mr-2 size-4" />
          Solicitar tutoría
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Solicitar tutoría</DialogTitle>
          <DialogDescription>
            Propón a {nombreTutor} una fecha y un lugar. Podrá aceptar o rechazar tu solicitud.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="asignatura">Asignatura *</Label>
            <Select
              defaultValue={asignaturas.length === 1 ? asignaturas[0].id : undefined}
              onValueChange={(v) => setValue('asignaturaId', v, { shouldValidate: true })}
            >
              <SelectTrigger id="asignatura" className="w-full" aria-invalid={!!errors.asignaturaId}>
                <SelectValue placeholder="Elige una asignatura" />
              </SelectTrigger>
              <SelectContent>
                {asignaturas.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.asignaturaId && <p className="text-xs text-destructive">{errors.asignaturaId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fechaPropuesta">Fecha y hora *</Label>
            <Input
              id="fechaPropuesta"
              type="datetime-local"
              onChange={(e) =>
                setValue('fechaPropuesta', e.target.value ? new Date(e.target.value) : undefined, {
                  shouldValidate: true,
                })
              }
              aria-invalid={!!errors.fechaPropuesta}
            />
            {errors.fechaPropuesta && <p className="text-xs text-destructive">{errors.fechaPropuesta.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lugar">Lugar *</Label>
            <Input
              id="lugar"
              placeholder="Biblioteca, aula 204, Google Meet..."
              maxLength={200}
              {...register('lugar')}
              aria-invalid={!!errors.lugar}
            />
            {errors.lugar && <p className="text-xs text-destructive">{errors.lugar.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nota">Nota para el tutor</Label>
            <Textarea
              id="nota"
              rows={3}
              maxLength={1000}
              placeholder="¿Qué tema necesitas repasar?"
              {...register('nota')}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Revisa tus solicitudes en <Link href="/tutorias/solicitudes" className="underline">Mis solicitudes</Link>.
          </p>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              {saving ? 'Enviando...' : 'Enviar solicitud'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
