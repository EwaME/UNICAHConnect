import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getPerfilById } from '@/lib/db/queries/perfiles';
import { User, BookOpen, Calendar, FileText, Users } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';

function getSaludo() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 18) return 'Buenas tardes';
  return 'Buenas noches';
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const perfil = await getPerfilById(user.id);
  const nombre = perfil?.nombres ?? user.email ?? 'Estudiante';

  const acciones = [
    {
      href: '/tutorias',
      icon: Users,
      titulo: 'Tutorías',
      descripcion: 'Encuentra un tutor o comparte lo que sabes',
      color: 'text-amber-600 bg-amber-50',
    },
    {
      href: '/perfil',
      icon: User,
      titulo: 'Mi Perfil',
      descripcion: 'Edita tu información y foto de perfil',
      color: 'text-brand-primary bg-brand-primary/10',
    },
    {
      href: '/feed',
      icon: FileText,
      titulo: 'Publicaciones',
      descripcion: 'Explora el feed de la comunidad',
      color: 'text-blue-600 bg-blue-50',
    },
    {
      href: '/eventos',
      icon: Calendar,
      titulo: 'Eventos',
      descripcion: 'Descubre eventos del campus',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      href: '/recursos',
      icon: BookOpen,
      titulo: 'Recursos',
      descripcion: 'Material académico compartido',
      color: 'text-purple-600 bg-purple-50',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <div className="rounded-2xl bg-brand-primary px-8 py-6 text-white">
        <p className="text-sm font-medium text-white/70">{getSaludo()},</p>
        <h1 className="mt-1 text-3xl font-bold">{nombre}</h1>
        {perfil?.carrera && (
          <p className="mt-1 text-sm text-white/80">
            {perfil.carrera}
            {perfil.añoAcademico ? ` · ${perfil.añoAcademico}° año` : ''}
          </p>
        )}
        <p className="mt-3 text-sm text-white/60">
          Bienvenido a UNICAH Connect — Campus Dios Espíritu Santo
        </p>
      </div>

      {/* Accesos rápidos */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">¿Qué deseas hacer hoy?</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {acciones.map((accion) => {
            const Icon = accion.icon;
            return (
              <Link key={accion.href} href={accion.href}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="flex flex-col gap-3 p-5">
                    <div className={`w-fit rounded-xl p-3 ${accion.color}`}>
                      <Icon className="size-6" />
                    </div>
                    <div>
                      <p className="font-semibold">{accion.titulo}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {accion.descripcion}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Actividad reciente — placeholder para otros integrantes */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Actividad reciente</h2>
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <FileText className="size-10 text-muted-foreground/40" />
            <p className="font-medium text-muted-foreground">Sin actividad reciente</p>
            <p className="text-sm text-muted-foreground">
              Aquí aparecerán publicaciones, eventos y recursos nuevos.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
