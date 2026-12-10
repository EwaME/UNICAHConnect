'use client';

import { useId, useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { motivoSchema } from '@/lib/validations/moderacion';
import type { ActionResult } from '@/types';

interface Props {
  trigger: React.ReactNode;
  titulo: string;
  descripcion: string;
  confirmar: string;
  exito: string;
  onConfirm: (motivo: string) => Promise<ActionResult>;
}

/** Pide un motivo obligatorio (5–500 caracteres) y ejecuta la acción. */
export function MotivoDialog({ trigger, titulo, descripcion, confirmar, exito, onConfirm }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const abridor = useRef<HTMLElement | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = motivoSchema.safeParse(motivo);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    startTransition(async () => {
      const res = await onConfirm(parsed.data);
      if (!res.success) {
        setError(res.error);
        return;
      }
      toast.success(exito);
      setOpen(false);
      setMotivo('');
      setError(null);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(valor) => {
        // Se guarda quién abrió el diálogo para devolverle el foco al cerrar (teclado y lectores de pantalla).
        if (valor) abridor.current = document.activeElement as HTMLElement | null;
        setOpen(valor);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="sm:max-w-md"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          abridor.current?.focus();
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>{descripcion}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={id}>Motivo *</Label>
            <Textarea
              id={id}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              rows={3}
              maxLength={500}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
              <p id={`${id}-error`} className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {confirmar}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
