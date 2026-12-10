'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Download, ExternalLink, Link2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResourceTypeIcon } from '@/components/resources/ResourceTypeIcon';
import { incrementarDescargaAction } from '@/app/(private)/recursos/actions';
import { parsearEnlaceVideo, PROVEEDOR_LABEL } from '@/lib/helpers/enlace-video';
import type { Resource } from '@/lib/db/queries/resources';

type Props = {
  recurso: Pick<Resource, 'id' | 'title' | 'tipo' | 'formato' | 'fileUrl' | 'fileType' | 'enlaceUrl'>;
};

function Vista({ recurso }: Props) {
  if (recurso.tipo === 'enlace') {
    const enlace = recurso.enlaceUrl ? parsearEnlaceVideo(recurso.enlaceUrl) : null;
    if (!enlace) return <p className="p-6 text-sm text-muted-foreground">No se puede mostrar este enlace.</p>;
    return (
      <iframe
        src={enlace.embedUrl}
        title={recurso.title}
        className="h-full w-full"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }

  const url = recurso.fileUrl ?? '';
  if (recurso.fileType?.startsWith('image/')) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={recurso.title} className="h-full w-full object-contain" />;
  }
  if (recurso.fileType?.startsWith('video/')) {
    return (
      <video src={url} controls preload="metadata" className="h-full w-full bg-black">
        Tu navegador no puede reproducir este video.
      </video>
    );
  }
  if (recurso.fileType?.includes('pdf')) {
    return <iframe src={url} title={recurso.title} className="h-full w-full" />;
  }
  return (
    <div className="flex flex-col items-center gap-2 text-muted-foreground">
      <ResourceTypeIcon fileType={recurso.fileType} formato={recurso.formato} className="size-12" />
      <span className="text-sm">{recurso.fileType ?? 'Archivo'}</span>
    </div>
  );
}

export function ResourcePreview({ recurso }: Props) {
  const [isPending, startTransition] = useTransition();
  const esEnlace = recurso.tipo === 'enlace';
  const proveedor = esEnlace && recurso.enlaceUrl ? parsearEnlaceVideo(recurso.enlaceUrl)?.proveedor : undefined;
  const esVideo = esEnlace || recurso.formato === 'video';

  function handleAbrir() {
    startTransition(async () => {
      const result = await incrementarDescargaAction(recurso.id);
      if (result.success) {
        window.open(result.data.url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error(result.error ?? 'No se pudo abrir el recurso');
      }
    });
  }

  async function handleCompartir() {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Enlace copiado al portapapeles');
  }

  const IconoAccion = esEnlace ? ExternalLink : Download;

  return (
    <div className="space-y-4">
      <div
        className={
          esVideo
            ? 'aspect-video w-full overflow-hidden rounded-xl border bg-black'
            : 'flex h-72 w-full items-center justify-center overflow-hidden rounded-xl border bg-muted'
        }
      >
        <Vista recurso={recurso} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleAbrir} disabled={isPending}>
          {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <IconoAccion className="mr-2 size-4" />}
          {esEnlace ? `Abrir en ${proveedor ? PROVEEDOR_LABEL[proveedor] : 'el sitio original'}` : 'Descargar'}
        </Button>
        <Button variant="outline" onClick={handleCompartir}>
          <Link2 className="mr-2 size-4" />
          Compartir
        </Button>
      </div>
    </div>
  );
}
