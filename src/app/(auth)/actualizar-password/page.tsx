import type { Metadata } from 'next';
import { GraduationCap } from 'lucide-react';
import { UpdatePasswordForm } from '@/components/auth/update-password-form';

export const metadata: Metadata = { title: 'Nueva contraseña — UNICAH Connect' };

export default function ActualizarPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2">
          <GraduationCap className="size-12 text-brand-primary" strokeWidth={1.5} />
        </div>

        <div className="space-y-1 text-center">
          <h2 className="text-2xl font-semibold">Nueva contraseña</h2>
          <p className="text-sm text-muted-foreground">
            Elige una contraseña segura para tu cuenta.
          </p>
        </div>

        <UpdatePasswordForm />
      </div>
    </div>
  );
}
