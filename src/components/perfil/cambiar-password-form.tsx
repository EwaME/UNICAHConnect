'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createClient } from '@/lib/supabase/client';
import { actualizarPasswordSchema, type ActualizarPasswordInput } from '@/lib/validations/auth';

export function CambiarPasswordForm() {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ActualizarPasswordInput>({ resolver: zodResolver(actualizarPasswordSchema) });

  async function onSubmit(data: ActualizarPasswordInput) {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: data.password });
    setLoading(false);

    if (error) {
      toast.error('No se pudo actualizar la contraseña.');
      return;
    }

    toast.success('Contraseña actualizada correctamente.');
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="cp-password">Nueva contraseña</Label>
        <Input
          id="cp-password"
          type="password"
          placeholder="Mínimo 8 caracteres, 1 mayúscula, 1 número"
          {...register('password')}
          aria-invalid={!!errors.password}
        />
        {errors.password && (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cp-confirm">Confirmar nueva contraseña</Label>
        <Input
          id="cp-confirm"
          type="password"
          placeholder="••••••••"
          {...register('confirmPassword')}
          aria-invalid={!!errors.confirmPassword}
        />
        {errors.confirmPassword && (
          <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
        )}
      </div>

      <Button type="submit" variant="outline" disabled={loading}>
        {loading ? (
          <Loader2 className="mr-2 size-4 animate-spin" />
        ) : (
          <Lock className="mr-2 size-4" />
        )}
        {loading ? 'Actualizando...' : 'Cambiar contraseña'}
      </Button>
    </form>
  );
}
