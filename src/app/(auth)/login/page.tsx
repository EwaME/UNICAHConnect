import type { Metadata } from 'next';
import { GraduationCap, Users, BookOpen, Calendar } from 'lucide-react';
import { AuthTabs } from '@/components/auth/auth-tabs';

export const metadata: Metadata = { title: 'Acceder — UNICAH Connect' };

const BENEFICIOS = [
  { icon: Users, texto: 'Encuentra tutores por asignatura' },
  { icon: BookOpen, texto: 'Comparte y descarga material de estudio' },
  { icon: Calendar, texto: 'Entérate de los eventos del campus' },
];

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
        <ul className="mt-8 space-y-3 text-sm text-white/80">
          {BENEFICIOS.map(({ icon: Icon, texto }) => (
            <li key={texto} className="flex items-center gap-3">
              <Icon className="size-5 shrink-0 text-white" />
              {texto}
            </li>
          ))}
        </ul>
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
