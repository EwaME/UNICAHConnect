'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cambiarDisponibilidadTutorAction } from '@/app/(private)/tutorias/actions';

export function DisponibilidadTutorToggle({ activo }: { activo: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function cambiar() {
    startTransition(async () => {
      const result = await cambiarDisponibilidadTutorAction(!activo);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(activo ? 'Ya no apareces en el directorio' : 'Vuelves a aparecer en el directorio');
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{activo ? 'Recibiendo solicitudes' : 'Perfil de tutor en pausa'}</p>
        <p className="text-sm text-muted-foreground">
          {activo
            ? 'Apareces en el directorio y los estudiantes pueden pedirte tutorías.'
            : 'No apareces en el directorio. Tus solicitudes en curso siguen activas.'}
        </p>
      </div>
      <Button variant={activo ? 'outline' : 'default'} disabled={pending} onClick={cambiar}>
        {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
        {activo ? 'Pausar' : 'Reactivar'}
      </Button>
    </div>
  );
}
