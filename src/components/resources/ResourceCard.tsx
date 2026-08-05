import Link from 'next/link';
import { Download, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ResourceTypeIcon } from '@/components/resources/ResourceTypeIcon';
import type { Resource } from '@/lib/db/queries/resources';

export function ResourceCard({ recurso, categoriaNombre }: { recurso: Resource; categoriaNombre?: string }) {
  return (
    <Link href={`/recursos/${recurso.id}`}>
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardContent className="flex h-full flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="rounded-lg bg-muted p-2">
              <ResourceTypeIcon fileType={recurso.fileType} className="size-5 text-muted-foreground" />
            </div>
            {recurso.isFeatured && (
              <Badge variant="secondary" className="gap-1 bg-amber-50 text-amber-700">
                <Star className="size-3 fill-current" />
                Destacado
              </Badge>
            )}
          </div>

          <div>
            <h3 className="font-semibold leading-snug">{recurso.title}</h3>
            {recurso.subject && <p className="text-sm text-muted-foreground">{recurso.subject}</p>}
          </div>

          <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
            {categoriaNombre && <Badge variant="outline">{categoriaNombre}</Badge>}
            <span className="flex items-center gap-1">
              <Download className="size-3.5" />
              {recurso.downloadsCount}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
