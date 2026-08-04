import type { Metadata } from 'next';
import { GraduationCap } from 'lucide-react';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = { title: 'Crear cuenta — UNICAH Connect' };

export default function RegistroPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-secondary p-4">
      <div className="w-full max-w-lg space-y-6 rounded-2xl bg-white p-8 shadow-md">
        <div className="flex flex-col items-center gap-2">
          <GraduationCap className="size-10 text-brand-primary" strokeWidth={1.5} />
          <h1 className="text-2xl font-bold">Crear cuenta</h1>
          <p className="text-sm text-muted-foreground">
            Solo se permiten correos @unicah.edu.hn
          </p>
        </div>
        <RegisterForm />
      </div>
    </div>
  );
}
