import type { Metadata } from 'next';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = { title: 'Iniciar sesión — UNICAH Connect' };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* Panel izquierdo — solo desktop */}
      <div className="hidden w-1/2 flex-col items-center justify-center gap-6 bg-brand-primary p-12 lg:flex">
        <GraduationCap className="size-20 text-white" strokeWidth={1.5} />
        <div className="text-center text-white">
          <h1 className="text-3xl font-bold">UNICAH Connect</h1>
          <p className="mt-2 text-base text-white/80">
            Portal académico del Campus Dios Espíritu Santo
          </p>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 text-center text-white/70 text-sm">
          <div>
            <p className="text-2xl font-bold text-white">350+</p>
            <p>Estudiantes</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">45+</p>
            <p>Publicaciones</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">120+</p>
            <p>Eventos</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">95%</p>
            <p>Satisfacción</p>
          </div>
        </div>
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex w-full flex-1 items-center justify-center p-4 lg:w-1/2">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex flex-col items-center gap-2 lg:hidden">
            <GraduationCap className="size-12 text-brand-primary" strokeWidth={1.5} />
          </div>

          <div className="space-y-1 text-center">
            <h2 className="text-2xl font-semibold">Iniciar sesión</h2>
            <p className="text-sm text-muted-foreground">
              Usa tu correo institucional UNICAH
            </p>
          </div>

          <LoginForm />
        </div>
      </div>
    </div>
  );
}
