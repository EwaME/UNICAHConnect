import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail } from 'lucide-react';

export const metadata: Metadata = { title: 'Verifica tu correo — UNICAH Connect' };

export default function VerificarPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-secondary p-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl bg-white p-8 shadow-md text-center">
        <Mail className="mx-auto size-14 text-brand-primary" strokeWidth={1.5} />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Verifica tu correo</h1>
          <p className="text-sm text-muted-foreground">
            Te enviamos un enlace de verificación a tu correo institucional UNICAH.
            Revisa tu bandeja de entrada y haz clic en el enlace para activar tu cuenta.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          ¿No recibiste el correo? Revisa tu carpeta de spam.
        </p>
        <Link
          href="/login"
          className="block text-sm font-medium text-brand-primary hover:text-brand-primary-hover"
        >
          Volver al inicio de sesión
        </Link>
      </div>
    </div>
  );
}
