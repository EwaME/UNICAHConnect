'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { eventoSchema, EVENTO_CATEGORIAS, type EventoInput } from '@/lib/validations/eventos';
import {
  crearEventoAction,
  editarEventoAction,
  subirImagenEventoAction,
} from '@/app/(private)/eventos/actions';
import type { Event } from '@/lib/db/queries/events';

function toDatetimeLocal(value: Date | string | null | undefined) {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type Props = { evento?: Event };

export function EventForm({ evento }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrl, setImageUrl] = useState(evento?.imageUrl ?? '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof eventoSchema>, unknown, z.output<typeof eventoSchema>>({
    resolver: zodResolver(eventoSchema),
    defaultValues: {
      title: evento?.title ?? '',
      description: evento?.description ?? '',
      category: evento?.category ?? '',
      location: evento?.location ?? '',
      startAt: evento?.startAt ? new Date(evento.startAt) : undefined,
      endAt: evento?.endAt ? new Date(evento.endAt) : undefined,
      capacity: evento?.capacity ?? undefined,
      imageUrl: evento?.imageUrl ?? '',
      status: evento?.status ?? 'published',
    },
  });

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const fd = new FormData();
    fd.append('image', file);
    const result = await subirImagenEventoAction(fd);
    setUploadingImage(false);

    if (result.success) {
      setImageUrl(result.data.imageUrl);
      setValue('imageUrl', result.data.imageUrl);
      toast.success('Imagen subida');
    } else {
      toast.error(result.error ?? 'Error al subir imagen');
    }
  }

  async function onSubmit(data: EventoInput) {
    setSaving(true);
    const fd = new FormData();
    fd.append('title', data.title);
    fd.append('description', data.description ?? '');
    fd.append('category', data.category ?? '');
    fd.append('location', data.location ?? '');
    fd.append('startAt', data.startAt.toISOString());
    if (data.endAt) fd.append('endAt', data.endAt.toISOString());
    if (data.capacity) fd.append('capacity', String(data.capacity));
    fd.append('imageUrl', imageUrl);
    fd.append('status', data.status);

    const result = evento ? await editarEventoAction(evento.id, fd) : await crearEventoAction(fd);
    setSaving(false);

    if (result.success) {
      toast.success(evento ? 'Evento actualizado' : 'Evento creado');
      router.push(evento ? `/eventos/${evento.id}` : `/eventos/${(result.data as { id: string }).id}`);
      router.refresh();
    } else {
      toast.error(result.error ?? 'Error al guardar');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-1.5">
        <Label>Imagen del evento</Label>
        <div className="flex items-center gap-4">
          <div className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-lg border bg-muted">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="size-6 text-muted-foreground" />
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploadingImage}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploadingImage && <Loader2 className="mr-2 size-4 animate-spin" />}
            {imageUrl ? 'Cambiar imagen' : 'Subir imagen'}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleImageChange}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">Título *</Label>
        <Input id="title" {...register('title')} aria-invalid={!!errors.title} />
        {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descripción</Label>
        <Textarea id="description" rows={4} {...register('description')} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="category">Categoría</Label>
          <Select defaultValue={evento?.category ?? ''} onValueChange={(v) => setValue('category', v)}>
            <SelectTrigger id="category">
              <SelectValue placeholder="Selecciona una categoría" />
            </SelectTrigger>
            <SelectContent>
              {EVENTO_CATEGORIAS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="location">Ubicación</Label>
          <Input id="location" placeholder="Auditorio, campus..." {...register('location')} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="startAt">Fecha y hora de inicio *</Label>
          <Input
            id="startAt"
            type="datetime-local"
            defaultValue={toDatetimeLocal(evento?.startAt)}
            onChange={(e) => setValue('startAt', e.target.value ? new Date(e.target.value) : undefined!)}
            aria-invalid={!!errors.startAt}
          />
          {errors.startAt && <p className="text-xs text-destructive">{errors.startAt.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endAt">Fecha y hora de fin</Label>
          <Input
            id="endAt"
            type="datetime-local"
            defaultValue={toDatetimeLocal(evento?.endAt)}
            onChange={(e) => setValue('endAt', e.target.value ? new Date(e.target.value) : undefined)}
            aria-invalid={!!errors.endAt}
          />
          {errors.endAt && <p className="text-xs text-destructive">{errors.endAt.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="capacity">Cupo máximo</Label>
          <Input id="capacity" type="number" min={1} placeholder="Sin límite" {...register('capacity')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="status">Estado</Label>
          <Select defaultValue={evento?.status ?? 'published'} onValueChange={(v) => setValue('status', v as EventoInput['status'])}>
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Borrador</SelectItem>
              <SelectItem value="published">Publicado</SelectItem>
              <SelectItem value="cancelled">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {saving ? 'Guardando...' : evento ? 'Guardar cambios' : 'Crear evento'}
        </Button>
      </div>
    </form>
  );
}
