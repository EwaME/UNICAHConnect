'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createClient } from '@/lib/supabase/client';
import { recuperarSchema, type RecuperarInput } from '@/lib/validations/auth';

export function RecoveryForm() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RecuperarInput>({ resolver: zodResolver(recuperarSchema) });

  async function onSubmit(data: RecuperarInput) {
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/nueva-contrasena`,
    });

    setLoading(false);

    if (error) {
      toast.error('Error al enviar el correo. Intenta nuevamente.');
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <CheckCircle2 className="size-12 text-feedback-success" />
        <div>
          <h3 className="font-semibold">Correo enviado</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Revisa tu bandeja de entrada en tu correo UNICAH y sigue las instrucciones.
          </p>
        </div>
        <Link href="/login" className="text-sm text-brand-primary hover:underline">
          Volver al inicio de sesión
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Correo institucional</Label>
        <Input
          id="email"
          type="email"
          placeholder="usuario@unicah.edu.hn"
          {...register('email')}
          aria-invalid={!!errors.email}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
        {loading ? 'Enviando...' : 'Enviar instrucciones'}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="text-brand-primary hover:underline">
          Volver al inicio de sesión
        </Link>
      </p>
    </form>
  );
}
