import type { Metadata } from 'next';
import Link from 'next/link';
import { GraduationCap, Users, BookOpen, Star, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/config/site';

export const metadata: Metadata = {
  title: `${siteConfig.name} — Portal académico`,
  description: siteConfig.description,
};

const PASOS = [
  { num: '01', titulo: 'Regístrate', desc: 'Crea tu cuenta con tu correo @unicah.edu.hn' },
  { num: '02', titulo: 'Completa tu perfil', desc: 'Agrega tu carrera, año y foto' },
  { num: '03', titulo: 'Explora', desc: 'Descubre publicaciones, eventos y recursos' },
  { num: '04', titulo: 'Conéctate', desc: 'Interactúa con la comunidad del campus' },
];

const STATS = [
  { valor: '350+', label: 'Estudiantes registrados', icon: Users },
  { valor: '120+', label: 'Publicaciones', icon: BookOpen },
  { valor: '45+', label: 'Eventos activos', icon: GraduationCap },
  { valor: '95%', label: 'Satisfacción', icon: Star },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-gradient-to-b from-brand-primary to-brand-primary-hover px-4 py-20 text-center text-white">
        <GraduationCap className="mb-6 size-20 opacity-90" strokeWidth={1.5} />
        <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
          Nunca vuelvas a estudiar solo.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-white/80">
          {siteConfig.description}
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="bg-white text-brand-primary hover:bg-white/90 font-semibold"
          >
            <Link href="/login?tab=registro">
              Registrarse gratis <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-white/40 bg-transparent text-white hover:bg-white/10"
          >
            <Link href="/login">Ya tengo cuenta</Link>
          </Button>
        </div>
      </section>

      {/* Estadísticas */}
      <section id="estadisticas" className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {STATS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="flex flex-col items-center gap-2 text-center">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-brand-primary/10">
                    <Icon className="size-6 text-brand-primary" />
                  </div>
                  <p className="text-3xl font-bold text-brand-primary">{s.valor}</p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="bg-brand-secondary py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <h2 className="mb-10 text-center text-3xl font-bold">¿Cómo funciona?</h2>
          <div className="grid gap-6 md:grid-cols-4">
            {PASOS.map((paso) => (
              <div key={paso.num} className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-4xl font-bold text-brand-primary/20">{paso.num}</p>
                <p className="mt-2 font-semibold">{paso.titulo}</p>
                <p className="mt-1 text-sm text-muted-foreground">{paso.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="bg-brand-primary py-16 text-center text-white">
        <div className="mx-auto max-w-2xl px-4 sm:px-8">
          <h2 className="text-3xl font-bold">¿Listo para conectarte?</h2>
          <p className="mt-4 text-white/80">
            Únete a la comunidad académica del Campus Dios Espíritu Santo.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 bg-white text-brand-primary hover:bg-white/90 font-semibold"
          >
            <Link href="/login?tab=registro">
              Crear mi cuenta <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
