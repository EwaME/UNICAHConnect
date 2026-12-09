'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { solicitudAccesoSchema } from '@/lib/validations/solicitudes';
import { solicitarAccesoAction } from './actions';
import type { z } from 'zod';

type FormValues = z.input<typeof solicitudAccesoSchema>;

function Campo({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function SolicitudForm() {
  const [enviada, setEnviada] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(solicitudAccesoSchema) });

  async function onSubmit(values: FormValues) {
    const res = await solicitarAccesoAction(values);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    setEnviada(true);
  }

  if (enviada) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border bg-white p-8 text-center">
        <CheckCircle2 className="size-10 text-green-600" />
        <p className="font-semibold">Solicitud enviada</p>
        <p className="text-sm text-muted-foreground">
          Un administrador la revisará. Te contactará por el correo o teléfono que indicaste para
          entregarte tus credenciales.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <Campo id="nombres" label="Nombres" error={errors.nombres?.message}>
          <Input id="nombres" {...register('nombres')} aria-invalid={!!errors.nombres} />
        </Campo>
        <Campo id="apellidos" label="Apellidos" error={errors.apellidos?.message}>
          <Input id="apellidos" {...register('apellidos')} aria-invalid={!!errors.apellidos} />
        </Campo>
      </div>
      <Campo id="correo" label="Correo personal" error={errors.correo?.message}>
        <Input id="correo" type="email" placeholder="tucorreo@gmail.com" {...register('correo')} aria-invalid={!!errors.correo} />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo id="telefono" label="Teléfono (opcional)" error={errors.telefono?.message}>
          <Input id="telefono" type="tel" {...register('telefono')} />
        </Campo>
        <Campo id="numeroCuenta" label="N.º de cuenta (opcional)" error={errors.numeroCuenta?.message}>
          <Input id="numeroCuenta" {...register('numeroCuenta')} />
        </Campo>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <Campo id="carrera" label="Carrera" error={errors.carrera?.message}>
            <Input id="carrera" {...register('carrera')} aria-invalid={!!errors.carrera} />
          </Campo>
        </div>
        <Campo id="anioEgreso" label="Año de egreso" error={errors.anioEgreso?.message}>
          <Input id="anioEgreso" type="number" inputMode="numeric" {...register('anioEgreso')} aria-invalid={!!errors.anioEgreso} />
        </Campo>
      </div>
      <Campo id="mensaje" label="Mensaje (opcional)" error={errors.mensaje?.message}>
        <Textarea id="mensaje" rows={3} placeholder="¿Cómo quieres participar en la comunidad?" {...register('mensaje')} />
      </Campo>
      {/* Honeypot: oculto para personas */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="sitioWeb">No llenar</label>
        <input id="sitioWeb" tabIndex={-1} autoComplete="off" {...register('sitioWeb')} />
      </div>
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" /> Enviando…
          </>
        ) : (
          'Enviar solicitud'
        )}
      </Button>
    </form>
  );
}
