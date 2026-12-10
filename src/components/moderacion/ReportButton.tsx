'use client';

import { Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { crearDenunciaAction } from '@/lib/actions/denuncias';
import type { TipoDenuncia } from '@/lib/db/schema';
import { MotivoDialog } from './MotivoDialog';

const NOMBRE: Record<TipoDenuncia, string> = {
  publicacion: 'publicación',
  comentario: 'comentario',
  recurso: 'recurso',
  perfil: 'perfil',
  mensaje: 'mensaje',
};

interface Props {
  tipo: TipoDenuncia;
  objetoId: string;
  /** Solo el ícono, para tarjetas y mensajes. */
  compacto?: boolean;
}

export function ReportButton({ tipo, objetoId, compacto }: Props) {
  return (
    <MotivoDialog
      trigger={
        compacto ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-lg text-muted-foreground hover:text-destructive"
            aria-label={`Denunciar ${NOMBRE[tipo]}`}
            title={`Denunciar ${NOMBRE[tipo]}`}
          >
            <Flag className="size-4" />
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Flag className="mr-2 size-4" />
            Denunciar
          </Button>
        )
      }
      titulo={`Denunciar ${NOMBRE[tipo]}`}
      descripcion="Un moderador revisará tu denuncia. Explica qué norma incumple."
      confirmar="Enviar denuncia"
      exito="Denuncia enviada. Gracias por avisar."
      onConfirm={(motivo) => crearDenunciaAction({ tipo, objetoId, motivo })}
    />
  );
}
