import Link from 'next/link';
import { MapPin, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Estrellas } from '@/components/tutorias/estrellas';
import { DIAS_SEMANA, MODALIDAD_LABEL } from '@/lib/helpers/tutorias';
import type { TutorListado } from '@/lib/db/queries/tutorias';

export function iniciales(nombres: string, apellidos: string) {
  return `${nombres[0] ?? ''}${apellidos[0] ?? ''}`.toUpperCase();
}

export function TutorCard({ tutor }: { tutor: TutorListado }) {
  const dias = [...new Set(tutor.disponibilidad.map((d) => d.diaSemana))]
    .map((d) => DIAS_SEMANA[d]?.slice(0, 3))
    .join(', ');

  return (
    <Card className="flex h-full flex-col">
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <Link href={`/tutorias/${tutor.id}`} className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarImage src={tutor.avatarUrl ?? undefined} alt="" />
            <AvatarFallback className="bg-brand-primary text-white">
              {iniciales(tutor.nombres, tutor.apellidos)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h3 className="truncate font-semibold hover:underline">
              {tutor.nombres} {tutor.apellidos}
            </h3>
            {tutor.carrera && <p className="truncate text-xs text-muted-foreground">{tutor.carrera}</p>}
            <Estrellas promedio={tutor.promedio} total={tutor.totalValoraciones} />
          </div>
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {tutor.asignaturas.slice(0, 4).map((a) => (
            <Badge key={a.id} variant="secondary" title={a.codigo}>
              {a.nombre}
            </Badge>
          ))}
          {tutor.asignaturas.length > 4 && <Badge variant="outline">+{tutor.asignaturas.length - 4}</Badge>}
        </div>

        <p className="line-clamp-2 text-sm text-muted-foreground">{tutor.descripcion}</p>

        <div className="mt-auto space-y-1 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0" />
            {tutor.campus} · {MODALIDAD_LABEL[tutor.modalidad]}
          </p>
          {dias && (
            <p className="flex items-center gap-1.5">
              <Clock className="size-3.5 shrink-0" />
              {dias}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
