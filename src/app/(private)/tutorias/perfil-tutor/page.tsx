import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { getActiveUser } from '@/lib/auth/session';
import { getPerfilTutorPropio } from '@/lib/db/queries/tutorias';
import { listarAsignaturas } from '@/lib/db/queries/catalogos';
import { Card, CardContent } from '@/components/ui/card';
import { PerfilTutorForm } from '@/components/tutorias/perfil-tutor-form';
import { DisponibilidadTutorToggle } from '@/components/tutorias/disponibilidad-tutor-toggle';

export const metadata: Metadata = { title: 'Mi perfil de tutor' };

export default async function PerfilTutorPage() {
  const user = await getActiveUser();
  if (!user) redirect('/login');

  const [perfil, asignaturas] = await Promise.all([
    getPerfilTutorPropio(user.id),
    listarAsignaturas({ soloActivas: true }),
  ]);
  const catalogo = asignaturas.map(({ id, codigo, nombre }) => ({ id, codigo, nombre }));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/tutorias"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand-primary"
      >
        <ArrowLeft className="size-3.5" />
        Volver al directorio
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{perfil ? 'Mi perfil de tutor' : 'Quiero ser tutor'}</h1>
          <p className="text-sm text-muted-foreground">
            Indica qué asignaturas dominas y cuándo puedes reunirte. Tu teléfono y número de cuenta no se
            muestran.
          </p>
        </div>
        {perfil && (
          <Link
            href={`/tutorias/${user.id}`}
            className="flex items-center gap-1 text-sm text-brand-primary hover:underline"
          >
            Ver mi perfil público <ExternalLink className="size-3.5" />
          </Link>
        )}
      </div>

      {perfil && <DisponibilidadTutorToggle activo={perfil.activo} />}

      <Card>
        <CardContent className="p-6">
          <PerfilTutorForm
            catalogo={catalogo}
            inicial={
              perfil && {
                descripcion: perfil.descripcion,
                modalidad: perfil.modalidad,
                asignaturaIds: perfil.asignaturas.map((a) => a.id),
                disponibilidad: perfil.disponibilidad,
              }
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
