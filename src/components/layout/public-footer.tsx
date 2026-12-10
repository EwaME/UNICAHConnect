import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { siteConfig } from '@/config/site';

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-brand-primary text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="size-6" strokeWidth={1.5} />
              <span className="font-bold">{siteConfig.name}</span>
            </div>
            <p className="text-sm text-white/70">
              Portal académico del Campus Dios Espíritu Santo, Universidad Católica de Honduras.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Navegación</p>
            <nav className="flex flex-col gap-1.5 text-sm text-white/70">
              <Link href="/" className="hover:text-white">Inicio</Link>
              <Link href="/login" className="hover:text-white">Iniciar sesión</Link>
              <Link href="/registro" className="hover:text-white">Crear cuenta</Link>
              <Link href="/legal/normas" className="hover:text-white">Normas de uso</Link>
              <Link href="/legal/privacidad" className="hover:text-white">Privacidad</Link>
              <Link href="/legal/derechos-autor" className="hover:text-white">Derechos de autor</Link>
            </nav>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Institución</p>
            <nav className="flex flex-col gap-1.5 text-sm text-white/70">
              <span>Campus Dios Espíritu Santo</span>
              <span>Choluteca, Honduras</span>
              <span>Universidad Católica de Honduras</span>
            </nav>
          </div>
        </div>
      </div>

      <div className="border-t border-white/20 px-4 py-4 text-center text-xs text-white/50 sm:px-8">
        © {year} {siteConfig.name}. Todos los derechos reservados.
      </div>
    </footer>
  );
}
