import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { GraduationCap, Inbox, UserCog } from 'lucide-react';
import { getActiveUser } from '@/lib/auth/session';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';
import { idSchema } from '@/lib/validations/tutorias';
import {
  contarSolicitudesPendientesTutor,
  getAsignaturasConTutor,
  getPerfilTutorPropio,
  listarTutores,
} from '@/lib/db/queries/tutorias';
import { Button } from '@/components/ui/button';
import { TutorCard } from '@/components/tutorias/tutor-card';
import { TutorFilters } from '@/components/tutorias/tutor-filters';

export const metadata: Metadata = { title: 'Tutorías' };

type SearchParams = { q?: string; asignatura?: string; dia?: string };

export default async function TutoriasPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await getActiveUser();
  if (!user) redirect('/login');

  const params = await searchParams;
  const dia = Number(params.dia);

  // RF-03: el campus sale del selector global; perfiles.campus guarda el nombre del campus.
  const { campusId, campus } = await getCampusSeleccionado();
  const campusNombre = campus.find((c) => c.id === campusId)?.nombre;

  const [tutores, asignaturas, miPerfilTutor, pendientes] = await Promise.all([
    listarTutores({
      busqueda: params.q?.trim().slice(0, 100) || undefined,
      asignaturaId: idSchema.safeParse(params.asignatura).success ? params.asignatura : undefined,
      dia: Number.isInteger(dia) && dia >= 1 && dia <= 7 ? dia : undefined,
      campusNombre,
    }),
    getAsignaturasConTutor(),
    getPerfilTutorPropio(user.id),
    contarSolicitudesPendientesTutor(user.id),
  ]);

  const hayFiltros = !!(params.q || params.asignatura || params.dia);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Tutorías</h1>
          <p className="text-sm text-muted-foreground">
            Encuentra a un compañero que te ayude con tu asignatura
            {campusNombre ? ` · Campus ${campusNombre}` : ' · Todos los campus'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/tutorias/solicitudes">
              <Inbox className="mr-2 size-4" />
              Mis solicitudes
              {pendientes > 0 && (
                <span className="ml-1.5 rounded-full bg-brand-primary px-1.5 text-xs text-white">{pendientes}</span>
              )}
            </Link>
          </Button>
          <Button asChild>
            <Link href="/tutorias/perfil-tutor">
              <UserCog className="mr-2 size-4" />
              {miPerfilTutor ? 'Mi perfil de tutor' : 'Quiero ser tutor'}
            </Link>
          </Button>
        </div>
      </div>

      <TutorFilters asignaturas={asignaturas} />

      {tutores.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center">
          <GraduationCap className="size-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">
            {hayFiltros ? 'Ningún tutor coincide con los filtros' : 'Todavía no hay tutores registrados'}
          </p>
          <p className="text-sm text-muted-foreground">
            {hayFiltros
              ? 'Prueba con otra asignatura u otro día.'
              : campusNombre
                ? 'Prueba eligiendo "Todos los campus" en el selector de arriba, o sé el primero en ofrecer tu ayuda.'
                : 'Sé el primero en ofrecer tu ayuda.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tutores.map((tutor) => (
            <TutorCard key={tutor.id} tutor={tutor} />
          ))}
        </div>
      )}
    </div>
  );
}
