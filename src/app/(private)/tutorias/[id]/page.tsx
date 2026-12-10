import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Clock, MapPin, MessageSquare, Pencil } from 'lucide-react';
import { getActiveUser } from '@/lib/auth/session';
import { getTutorPublico, listarValoracionesTutor, tieneSolicitudPendiente } from '@/lib/db/queries/tutorias';
import { idSchema } from '@/lib/validations/tutorias';
import { DIAS_SEMANA, MODALIDAD_LABEL, formatFecha, formatHora } from '@/lib/helpers/tutorias';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Estrellas, EstrellasFijas } from '@/components/tutorias/estrellas';
import { iniciales } from '@/components/tutorias/tutor-card';
import { SolicitarTutoriaDialog } from '@/components/tutorias/solicitar-tutoria-dialog';
import { ReportButton } from '@/components/moderacion/ReportButton';

type Params = { params: Promise<{ id: string }> };

async function cargarTutor(id: string) {
  if (!idSchema.safeParse(id).success) return null;
  return getTutorPublico(id);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const tutor = await cargarTutor((await params).id);
  return { title: tutor ? `${tutor.nombres} ${tutor.apellidos} — Tutor` : 'Tutor' };
}

export default async function TutorDetallePage({ params }: Params) {
  const user = await getActiveUser();
  if (!user) redirect('/login');

  const { id } = await params;
  const tutor = await cargarTutor(id);
  if (!tutor) notFound();

  const esPropio = tutor.id === user.id;
  const [valoraciones, pendiente] = await Promise.all([
    listarValoracionesTutor(tutor.id),
    esPropio ? false : tieneSolicitudPendiente(user.id, tutor.id),
  ]);

  const nombre = `${tutor.nombres} ${tutor.apellidos}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/tutorias"
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-brand-primary"
      >
        <ArrowLeft className="size-3.5" />
        Volver al directorio
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="size-20">
            <AvatarImage src={tutor.avatarUrl ?? undefined} alt="" />
            <AvatarFallback className="bg-brand-primary text-xl text-white">
              {iniciales(tutor.nombres, tutor.apellidos)}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold">{nombre}</h1>
            <p className="text-sm text-muted-foreground">
              {[tutor.carrera, tutor.egresado ? 'Graduado' : null].filter(Boolean).join(' · ')}
            </p>
            <Estrellas promedio={tutor.promedio} total={tutor.totalValoraciones} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!esPropio && tutor.activo && <ReportButton tipo="perfil" objetoId={tutor.id} />}
          {esPropio ? (
            <Button variant="outline" asChild>
              <Link href="/tutorias/perfil-tutor">
                <Pencil className="mr-2 size-4" />
                Editar mi perfil
              </Link>
            </Button>
          ) : !tutor.activo || tutor.asignaturas.length === 0 ? (
            <Badge variant="outline">No recibe solicitudes por ahora</Badge>
          ) : pendiente ? (
            <Button variant="outline" asChild>
              <Link href="/tutorias/solicitudes">Ya tienes una solicitud pendiente</Link>
            </Button>
          ) : (
            <SolicitarTutoriaDialog tutorId={tutor.id} nombreTutor={tutor.nombres} asignaturas={tutor.asignaturas} />
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tutor.asignaturas.map((a) => (
          <Badge key={a.id} variant="secondary" className="h-7 text-sm" title={a.codigo}>
            {a.nombre}
          </Badge>
        ))}
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold">Sobre la tutoría</h2>
        <p className="whitespace-pre-line text-sm text-muted-foreground">{tutor.descripcion}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Clock className="size-4 text-muted-foreground" /> Horarios
            </p>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {tutor.disponibilidad.map((b, i) => (
                <li key={i}>
                  {DIAS_SEMANA[b.diaSemana]}: {formatHora(b.horaInicio)} – {formatHora(b.horaFin)}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <MapPin className="size-4 text-muted-foreground" /> Modalidad
            </p>
            <p className="text-sm text-muted-foreground">
              {MODALIDAD_LABEL[tutor.modalidad]} · Campus {tutor.campus}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <MessageSquare className="size-4" /> Valoraciones ({tutor.totalValoraciones})
        </h2>
        {valoraciones.length === 0 ? (
          <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
            Este tutor todavía no tiene valoraciones.
          </p>
        ) : (
          <div className="divide-y rounded-lg border">
            {valoraciones.map((v) => (
              <div key={v.id} className="space-y-1 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <EstrellasFijas valor={v.puntuacion} />
                    <span className="text-sm font-medium">
                      {v.nombres} {v.apellidos[0]}.
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {v.asignatura} · {formatFecha(v.createdAt)}
                  </span>
                </div>
                {v.comentario && <p className="text-sm text-muted-foreground">{v.comentario}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
