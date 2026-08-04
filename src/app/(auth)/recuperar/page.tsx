import type { Metadata } from 'next';
import { GraduationCap } from 'lucide-react';
import { RecoveryForm } from '@/components/auth/recovery-form';

export const metadata: Metadata = { title: 'Recuperar contraseña — UNICAH Connect' };

export default function RecuperarPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-secondary p-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl bg-white p-8 shadow-md">
        <div className="flex flex-col items-center gap-2">
          <GraduationCap className="size-10 text-brand-primary" strokeWidth={1.5} />
          <h1 className="text-2xl font-bold">Recuperar contraseña</h1>
          <p className="text-sm text-muted-foreground text-center">
            Te enviaremos instrucciones a tu correo UNICAH
          </p>
        </div>
        <RecoveryForm />
      </div>
    </div>
  );
}
