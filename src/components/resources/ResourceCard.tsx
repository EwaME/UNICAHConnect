import Link from 'next/link';
import { Download, MapPin, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ResourceTypeIcon } from '@/components/resources/ResourceTypeIcon';
import { FORMATOS_RECURSO } from '@/lib/helpers/formato-recurso';
import type { ResourceListItem } from '@/lib/db/queries/resources';

export function asignaturaLabel(recurso: Pick<ResourceListItem, 'asignaturaCodigo' | 'asignaturaNombre' | 'subject'>) {
  if (recurso.asignaturaNombre) return `${recurso.asignaturaCodigo} · ${recurso.asignaturaNombre}`;
  return recurso.subject;
}

export function ResourceCard({ recurso, categoriaNombre }: { recurso: ResourceListItem; categoriaNombre?: string }) {
  const asignatura = asignaturaLabel(recurso);

  return (
    <Link href={`/recursos/${recurso.id}`}>
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardContent className="flex h-full flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="rounded-lg bg-muted p-2">
              <ResourceTypeIcon
                fileType={recurso.fileType}
                formato={recurso.formato}
                className="size-5 text-muted-foreground"
              />
            </div>
            {recurso.isFeatured && (
              <Badge variant="secondary" className="gap-1 bg-amber-50 text-amber-700">
                <Star className="size-3 fill-current" />
                Destacado
              </Badge>
            )}
          </div>

          <div className="space-y-0.5">
            <h3 className="font-semibold leading-snug">{recurso.title}</h3>
            {asignatura && <p className="text-sm text-muted-foreground">{asignatura}</p>}
            {recurso.carreraNombre && <p className="text-xs text-muted-foreground">{recurso.carreraNombre}</p>}
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {recurso.formato && <Badge variant="outline">{FORMATOS_RECURSO[recurso.formato]}</Badge>}
            {categoriaNombre && <Badge variant="outline">{categoriaNombre}</Badge>}
            {recurso.campusNombre && (
              <span className="flex items-center gap-0.5">
                <MapPin className="size-3" />
                {recurso.campusNombre}
              </span>
            )}
            <span className="ml-auto flex items-center gap-1">
              <Download className="size-3.5" />
              {recurso.downloadsCount}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
