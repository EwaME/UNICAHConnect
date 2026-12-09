import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { SolicitudForm } from './solicitud-form';

export const metadata: Metadata = { title: 'Solicitar acceso — UNICAH Connect' };

export default function SolicitarAccesoPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6 py-8">
        <Link
          href="/login"
          className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-brand-primary"
        >
          <ArrowLeft className="size-3.5" />
          Volver a iniciar sesión
        </Link>
        <div className="flex flex-col items-center gap-2 text-center">
          <GraduationCap className="size-12 text-brand-primary" strokeWidth={1.5} />
          <h1 className="text-xl font-bold text-brand-primary">Acceso para graduados</h1>
          <p className="text-sm text-muted-foreground">
            Si ya no tienes correo institucional activo, envía tu solicitud. Un administrador la
            revisará y te entregará tus credenciales.
          </p>
        </div>
        <SolicitudForm />
      </div>
    </div>
  );
}
