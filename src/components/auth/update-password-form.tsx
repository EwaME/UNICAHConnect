'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { PasswordStrength } from '@/components/ui/password-strength';
import { createClient } from '@/lib/supabase/client';
import { actualizarPasswordSchema, type ActualizarPasswordInput } from '@/lib/validations/auth';

export function UpdatePasswordForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ActualizarPasswordInput>({ resolver: zodResolver(actualizarPasswordSchema) });

  const passwordValue = watch('password', '');
  const confirmPasswordValue = watch('confirmPassword', '');

  async function onSubmit(data: ActualizarPasswordInput) {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: data.password });
    setLoading(false);

    if (error) {
      toast.error('No se pudo actualizar la contraseña. Intenta de nuevo.');
      return;
    }

    toast.success('Contraseña actualizada correctamente.');
    router.push('/dashboard');
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="password">Nueva contraseña</Label>
        <PasswordInput
          id="password"
          placeholder="••••••••"
          {...register('password')}
          aria-invalid={!!errors.password}
        />
        <PasswordStrength value={passwordValue} />
        {errors.password && (
          <p className="text-sm text-destructive">{errors.password.message}</p>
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
          <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
        {loading ? 'Actualizando...' : 'Actualizar contraseña'}
      </Button>
    </form>
  );
}
