import type { Metadata } from 'next';
import { GraduationCap } from 'lucide-react';
import { AuthTabs } from '@/components/auth/auth-tabs';

export const metadata: Metadata = { title: 'Acceder — UNICAH Connect' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const defaultTab = tab === 'registro' ? 'registro' : 'login';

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
        <div className="mt-8 grid grid-cols-2 gap-4 text-center text-sm text-white/70">
          <div>
            <p className="text-2xl font-bold text-white">350+</p>
            <p>Estudiantes</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">45+</p>
            <p>Tutores activos</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">120+</p>
            <p>Tutorías realizadas</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">95%</p>
            <p>Satisfacción</p>
          </div>
        </div>
      </div>

      {/* Panel derecho — formularios */}
      <div className="flex w-full flex-1 items-center justify-center p-4 lg:w-1/2">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex flex-col items-center gap-2 lg:hidden">
            <GraduationCap className="size-12 text-brand-primary" strokeWidth={1.5} />
            <p className="font-bold text-brand-primary">UNICAH Connect</p>
          </div>
          <AuthTabs defaultTab={defaultTab} />
        </div>
      </div>
    </div>
  );
}
