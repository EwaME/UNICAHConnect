'use client';

import { useState, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PhoneInput } from '@/components/ui/phone-input';
import { editarPerfilSchema, CARRERAS_UNICAH, type EditarPerfilInput } from '@/lib/validations/perfil';
import { actualizarPerfilAction, actualizarAvatarAction } from '@/app/(private)/perfil/actions';
import type { Perfil } from '@/lib/db/queries/perfiles';

type Props = { perfil: Perfil };

export function PerfilForm({ perfil }: Props) {
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(perfil.avatarUrl ?? '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    watch,
    formState: { errors },
  } = useForm<EditarPerfilInput>({
    resolver: zodResolver(editarPerfilSchema),
    defaultValues: {
      nombres: perfil.nombres,
      apellidos: perfil.apellidos,
      telefono: perfil.telefono ?? '',
      numeroCuenta: perfil.numeroCuenta ?? '',
      carrera: perfil.carrera ?? '',
      añoAcademico: perfil.añoAcademico ?? 1,
      biografia: perfil.biografia ?? '',
    },
  });

  const carreraValue = watch('carrera', perfil.carrera ?? '');
  const maxAño = carreraValue === 'Medicina' ? 8 : 5;
  const initials = `${perfil.nombres[0] ?? ''}${perfil.apellidos[0] ?? ''}`.toUpperCase();

  async function onSubmit(data: EditarPerfilInput) {
    setSaving(true);
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => fd.append(k, String(v ?? '')));
    const result = await actualizarPerfilAction(fd);
    setSaving(false);

    if (result.success) {
      toast.success('Perfil actualizado correctamente');
    } else {
      toast.error(result.error ?? 'Error al guardar');
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    const fd = new FormData();
    fd.append('avatar', file);
    const result = await actualizarAvatarAction(fd);
    setUploadingAvatar(false);

    if (result.success) {
      setAvatarUrl(result.data.avatarUrl);
      toast.success('Foto actualizada');
    } else {
      toast.error(result.error ?? 'Error al subir imagen');
    }
  }

  return (
    <div className="space-y-8">
      {/* Avatar */}
      <div className="flex items-center gap-6">
        <div className="relative">
          <Avatar className="size-24">
            <AvatarImage src={avatarUrl || undefined} />
            <AvatarFallback className="bg-brand-primary text-white text-2xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAvatar}
            className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-brand-primary text-white shadow-md hover:bg-brand-primary-hover disabled:opacity-60"
            aria-label="Cambiar foto de perfil"
          >
            {uploadingAvatar ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Camera className="size-4" />
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleAvatarChange}
          />
        </div>
        <div>
          <p className="font-semibold">
            {perfil.nombres} {perfil.apellidos}
          </p>
          <p className="text-sm text-muted-foreground">{perfil.correoInstitucional}</p>
          <p className="mt-1 text-xs capitalize text-brand-primary font-medium">
            {perfil.rol}
          </p>
        </div>
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="nombres">Nombres *</Label>
            <Input id="nombres" {...register('nombres')} aria-invalid={!!errors.nombres} />
            {errors.nombres && <p className="text-xs text-destructive">{errors.nombres.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="apellidos">Apellidos *</Label>
            <Input id="apellidos" {...register('apellidos')} aria-invalid={!!errors.apellidos} />
            {errors.apellidos && <p className="text-xs text-destructive">{errors.apellidos.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="telefono">Teléfono</Label>
            <Controller
              name="telefono"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  id="telefono"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  ref={field.ref}
                />
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="numeroCuenta">Número de cuenta</Label>
            <Input id="numeroCuenta" placeholder="20XXXXXX" {...register('numeroCuenta')} />
          </div>
        </div>

        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-3 space-y-1.5">
            <Label htmlFor="carrera">Carrera *</Label>
            <Select
              defaultValue={perfil.carrera ?? ''}
              onValueChange={(v) => setValue('carrera', v)}
            >
              <SelectTrigger id="carrera" aria-invalid={!!errors.carrera} className="w-full overflow-hidden">
                <SelectValue placeholder="Selecciona tu carrera" />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-60">
                {CARRERAS_UNICAH.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.carrera && <p className="text-xs text-destructive">{errors.carrera.message}</p>}
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="año">Año de estudio *</Label>
            <Select
              defaultValue={String(perfil.añoAcademico ?? 1)}
              onValueChange={(v) => setValue('añoAcademico', Number(v))}
            >
              <SelectTrigger id="año">
                <SelectValue placeholder="Año" />
              </SelectTrigger>
              <SelectContent position="popper">
                {Array.from({ length: maxAño }, (_, i) => i + 1).map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}° año</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="biografia">Biografía</Label>
          <Textarea
            id="biografia"
            rows={4}
            placeholder="Cuéntanos un poco sobre ti, tus intereses académicos, fortalezas..."
            {...register('biografia')}
          />
          {errors.biografia && <p className="text-xs text-destructive">{errors.biografia.message}</p>}
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </div>
  );
}
