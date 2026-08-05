'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Download, Link2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResourceTypeIcon } from '@/components/resources/ResourceTypeIcon';
import { incrementarDescargaAction } from '@/app/(private)/recursos/actions';
import type { Resource } from '@/lib/db/queries/resources';

export function ResourcePreview({ recurso }: { recurso: Resource }) {
  const [isPending, startTransition] = useTransition();
  const esImagen = recurso.fileType?.includes('image');
  const esPdf = recurso.fileType?.includes('pdf');

  function handleDescargar() {
    startTransition(async () => {
      const result = await incrementarDescargaAction(recurso.id);
      if (result.success) {
        window.open(result.data.url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error(result.error ?? 'No se pudo descargar el recurso');
      }
    });
  }

  async function handleCompartir() {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Enlace copiado al portapapeles');
  }

  return (
    <div className="space-y-4">
      <div className="flex h-72 w-full items-center justify-center overflow-hidden rounded-xl border bg-muted">
        {esImagen ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={recurso.fileUrl} alt={recurso.title} className="h-full w-full object-contain" />
        ) : esPdf ? (
          <iframe src={recurso.fileUrl} title={recurso.title} className="h-full w-full" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ResourceTypeIcon fileType={recurso.fileType} className="size-12" />
            <span className="text-sm">{recurso.fileType ?? 'Archivo'}</span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleDescargar} disabled={isPending}>
          {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Download className="mr-2 size-4" />}
          Descargar
        </Button>
        <Button variant="outline" onClick={handleCompartir}>
          <Link2 className="mr-2 size-4" />
          Compartir
        </Button>
      </div>
    </div>
  );
}
