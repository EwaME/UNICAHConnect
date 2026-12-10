'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MODALIDADES, perfilTutorSchema } from '@/lib/validations/tutorias';
import { DIAS_SEMANA, MODALIDAD_LABEL, formatHora } from '@/lib/helpers/tutorias';
import { guardarPerfilTutorAction } from '@/app/(private)/tutorias/actions';
import type { BloqueDisponibilidad } from '@/lib/db/queries/tutorias';
import type { ModalidadTutoria } from '@/lib/db/schema/tutorias';

type AsignaturaCatalogo = { id: string; codigo: string; nombre: string };

type Props = {
  /** Asignaturas activas del catalogo (Persona C). */
  catalogo: AsignaturaCatalogo[];
  inicial: {
    descripcion: string;
    modalidad: ModalidadTutoria;
    asignaturaIds: string[];
    disponibilidad: BloqueDisponibilidad[];
  } | null;
};

/** Minusculas y sin tildes, para que "calculo" encuentre "Cálculo". */
function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

type FormInput = z.input<typeof perfilTutorSchema>;
type FormOutput = z.output<typeof perfilTutorSchema>;

export function PerfilTutorForm({ catalogo, inicial }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [filtro, setFiltro] = useState('');

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(perfilTutorSchema),
    defaultValues: {
      descripcion: inicial?.descripcion ?? '',
      modalidad: inicial?.modalidad ?? 'ambas',
      asignaturaIds: inicial?.asignaturaIds ?? [],
      disponibilidad: inicial?.disponibilidad.map((b) => ({
        diaSemana: b.diaSemana,
        horaInicio: formatHora(b.horaInicio),
        horaFin: formatHora(b.horaFin),
      })) ?? [{ diaSemana: 1, horaInicio: '14:00', horaFin: '16:00' }],
    },
  });

  const horarios = useFieldArray({ control, name: 'disponibilidad' });
  const seleccionadas = useWatch({ control, name: 'asignaturaIds' }) ?? [];
  const porId = new Map(catalogo.map((a) => [a.id, a]));

  const termino = normalizar(filtro.trim());
  const sugerencias = termino
    ? catalogo
        .filter((a) => !seleccionadas.includes(a.id))
        .filter((a) => normalizar(`${a.codigo} ${a.nombre}`).includes(termino))
        .slice(0, 8)
    : [];

  function agregarAsignatura(id: string) {
    if (seleccionadas.includes(id)) return;
    if (seleccionadas.length >= 10) {
      toast.error('Máximo 10 asignaturas');
      return;
    }
    setValue('asignaturaIds', [...seleccionadas, id], { shouldValidate: true });
    setFiltro('');
  }

  function quitarAsignatura(id: string) {
    setValue(
      'asignaturaIds',
      seleccionadas.filter((a) => a !== id),
      { shouldValidate: true }
    );
  }

  async function onSubmit(data: FormOutput) {
    setSaving(true);
    const result = await guardarPerfilTutorAction(data);
    setSaving(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(inicial ? 'Perfil de tutor actualizado' : '¡Ya eres tutor! Los estudiantes pueden encontrarte.');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="descripcion">¿Cómo puedes ayudar? *</Label>
        <Textarea
          id="descripcion"
          rows={4}
          placeholder="Ej.: Llevo Cálculo I y II con buena nota; explico con ejercicios resueltos paso a paso."
          {...register('descripcion')}
          aria-invalid={!!errors.descripcion}
        />
        {errors.descripcion && <p className="text-xs text-destructive">{errors.descripcion.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="modalidad">Modalidad *</Label>
        <Select
          defaultValue={inicial?.modalidad ?? 'ambas'}
          onValueChange={(v) => setValue('modalidad', v as ModalidadTutoria)}
        >
          <SelectTrigger id="modalidad" className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODALIDADES.map((m) => (
              <SelectItem key={m} value={m}>
                {MODALIDAD_LABEL[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="buscar-asignatura">Asignaturas que ofreces *</Label>
        {catalogo.length === 0 ? (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Todavía no hay asignaturas en el catálogo. Pide a un administrador que las agregue.
          </p>
        ) : (
          <div className="relative">
            <Input
              id="buscar-asignatura"
              placeholder="Busca por nombre o código, ej.: Cálculo o MAT-101"
              autoComplete="off"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (sugerencias[0]) agregarAsignatura(sugerencias[0].id);
                }
              }}
            />
            {termino && (
              <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-md border bg-popover shadow-md">
                {sugerencias.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">Sin resultados en el catálogo</li>
                ) : (
                  sugerencias.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => agregarAsignatura(a.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                      >
                        <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="font-mono text-xs text-muted-foreground">{a.codigo}</span>
                        {a.nombre}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        )}
        {seleccionadas.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {seleccionadas.map((id) => {
              const nombre = porId.get(id)?.nombre ?? 'Asignatura no disponible';
              return (
                <Badge key={id} variant="secondary" className="h-7 gap-1 pr-1 text-sm">
                  {nombre}
                  <button
                    type="button"
                    onClick={() => quitarAsignatura(id)}
                    className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    aria-label={`Quitar ${nombre}`}
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              );
            })}
          </div>
        )}
        {errors.asignaturaIds && (
          <p className="text-xs text-destructive">
            {errors.asignaturaIds.message ?? errors.asignaturaIds.root?.message ?? 'Revisa las asignaturas'}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label>Horarios disponibles *</Label>
        <div className="space-y-2">
          {horarios.fields.map((campo, i) => {
            const error = errors.disponibilidad?.[i];
            return (
              <div key={campo.id} className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    defaultValue={String(campo.diaSemana)}
                    onValueChange={(v) => setValue(`disponibilidad.${i}.diaSemana`, Number(v))}
                  >
                    <SelectTrigger className="w-36" aria-label="Día">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(DIAS_SEMANA).map(([num, nombre]) => (
                        <SelectItem key={num} value={num}>
                          {nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="time"
                    className="w-32"
                    aria-label="Hora de inicio"
                    {...register(`disponibilidad.${i}.horaInicio`)}
                  />
                  <span className="text-sm text-muted-foreground">a</span>
                  <Input
                    type="time"
                    className="w-32"
                    aria-label="Hora de fin"
                    {...register(`disponibilidad.${i}.horaFin`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => horarios.remove(i)}
                    aria-label="Quitar horario"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                {error && (
                  <p className="text-xs text-destructive">
                    {error.horaFin?.message ?? error.horaInicio?.message ?? error.diaSemana?.message}
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={horarios.fields.length >= 21}
          onClick={() => horarios.append({ diaSemana: 1, horaInicio: '14:00', horaFin: '16:00' })}
        >
          <Plus className="mr-1 size-4" />
          Agregar horario
        </Button>
        {errors.disponibilidad?.message && (
          <p className="text-xs text-destructive">{errors.disponibilidad.message}</p>
        )}
        {errors.disponibilidad?.root?.message && (
          <p className="text-xs text-destructive">{errors.disponibilidad.root.message}</p>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {saving ? 'Guardando...' : inicial ? 'Guardar cambios' : 'Crear perfil de tutor'}
        </Button>
      </div>
    </form>
  );
}
