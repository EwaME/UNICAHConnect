'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrength } from '@/components/ui/password-strength';
import { PhoneInput } from '@/components/ui/phone-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createClient } from '@/lib/supabase/client';
import { DOMINIO_INSTITUCIONAL } from '@/config/auth';
import { registroSchema, type RegistroInput } from '@/lib/validations/auth';
import { CARRERAS_UNICAH } from '@/lib/validations/perfil';

export function RegisterForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<RegistroInput>({ resolver: zodResolver(registroSchema) });

  const passwordValue = watch('password', '');
  const confirmPasswordValue = watch('confirmPassword', '');
  const carreraValue = watch('carrera', '');
  const añoValue = watch('añoAcademico');

  async function onSubmit(data: RegistroInput) {
    setLoading(true);

    const supabase = createClient();

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: data.correoInstitucional.trim().toLowerCase(),
      password: data.password,
      options: {
        data: {
          nombres: data.nombres,
          apellidos: data.apellidos,
          telefono: data.telefono ?? null,
          carrera: data.carrera,
          año_academico: data.añoAcademico,
        },
      },
    });

    setLoading(false);

    if (signUpError) {
      if (signUpError.message.includes('already registered')) {
        toast.error('Este correo ya está registrado.');
      } else if (signUpError.message.includes('Database error')) {
        toast.error(`Solo se permiten correos @${DOMINIO_INSTITUCIONAL}.`);
      } else {
        toast.error('Error al crear la cuenta. Intenta nuevamente.');
      }
      return;
    }

    // Con "Confirm email" desactivado (demo) Supabase devuelve sesion de inmediato.
    router.push(signUpData.session ? '/dashboard' : '/verificar');
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="nombres">Nombres</Label>
          <Input
            id="nombres"
            placeholder="Juan"
            {...register('nombres')}
            aria-invalid={!!errors.nombres}
          />
          {errors.nombres && (
            <p className="text-xs text-destructive">{errors.nombres.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="apellidos">Apellidos</Label>
          <Input
            id="apellidos"
            placeholder="Pérez"
            {...register('apellidos')}
            aria-invalid={!!errors.apellidos}
          />
          {errors.apellidos && (
            <p className="text-xs text-destructive">{errors.apellidos.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="correo">Correo</Label>
        <Input
          id="correo"
          type="email"
          placeholder={`usuario@${DOMINIO_INSTITUCIONAL}`}
          {...register('correoInstitucional')}
          aria-invalid={!!errors.correoInstitucional}
        />
        {errors.correoInstitucional && (
          <p className="text-xs text-destructive">{errors.correoInstitucional.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="telefono">
          Teléfono <span className="text-muted-foreground">(opcional)</span>
        </Label>
        <Controller
          name="telefono"
          control={control}
          render={({ field }) => (
            <PhoneInput
              id="telefono"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              ref={field.ref}
              aria-invalid={!!errors.telefono}
            />
          )}
        />
        {errors.telefono && (
          <p className="text-xs text-destructive">{errors.telefono.message}</p>
        )}
      </div>

      <div className="grid grid-cols-5 gap-3">
        <div className="col-span-3 space-y-1.5">
          <Label htmlFor="carrera">Carrera</Label>
          <Controller
            name="carrera"
            control={control}
            render={({ field }) => (
              <Select value={field.value ?? ''} onValueChange={field.onChange}>
                <SelectTrigger id="carrera" aria-invalid={!!errors.carrera} className="w-full overflow-hidden">
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-60">
                  {CARRERAS_UNICAH.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.carrera && (
            <p className="text-xs text-destructive">{errors.carrera.message}</p>
          )}
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="año">Año de estudio</Label>
          <Controller
            name="añoAcademico"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(v) => field.onChange(Number(v))}
              >
                <SelectTrigger id="año" aria-invalid={!!errors.añoAcademico}>
                  <SelectValue placeholder="Año" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {Array.from(
                    { length: carreraValue === 'Medicina' ? 8 : 5 },
                    (_, i) => i + 1
                  ).map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}° año</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.añoAcademico && (
            <p className="text-xs text-destructive">{errors.añoAcademico.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <PasswordInput
          id="password"
          placeholder="Mín. 8 caracteres, 1 mayúscula, 1 número"
          {...register('password')}
          aria-invalid={!!errors.password}
        />
        <PasswordStrength value={passwordValue} />
        {errors.password && (
          <p className="text-xs text-destructive">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
        <PasswordInput
          id="confirmPassword"
          placeholder="••••••••"
          {...register('confirmPassword')}
          aria-invalid={!!errors.confirmPassword}
          showValid={confirmPasswordValue.length > 0 && confirmPasswordValue === passwordValue}
          showInvalid={confirmPasswordValue.length > 0 && confirmPasswordValue !== passwordValue}
        />
        {errors.confirmPassword && (
          <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
        )}
      </div>

      <div className="flex items-start gap-2">
        <input
          id="terminos"
          type="checkbox"
          className="mt-1 h-4 w-4 rounded border-border"
          {...register('aceptaTerminos')}
        />
        <Label htmlFor="terminos" className="text-sm font-normal leading-snug">
          Acepto los{' '}
          <Link href="/terminos" className="text-brand-primary hover:underline">
            términos de uso
          </Link>{' '}
          y la{' '}
          <Link href="/privacidad" className="text-brand-primary hover:underline">
            política de privacidad
          </Link>
        </Label>
      </div>
      {errors.aceptaTerminos && (
        <p className="text-xs text-destructive">{errors.aceptaTerminos.message}</p>
      )}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
        {loading ? 'Creando cuenta...' : 'Crear cuenta'}
      </Button>
    </form>
  );
}
