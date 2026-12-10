'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BookMarked, Loader2, Pencil, Plus, Power, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { asignaturaSchema, type AsignaturaInput } from '@/lib/validations/catalogos';
import type { AsignaturaConCarreras, Carrera } from '@/lib/db/queries/catalogos';
import {
  activarAsignaturaAction,
  crearAsignaturaAction,
  desactivarAsignaturaAction,
  editarAsignaturaAction,
} from './actions';
import { Paginacion } from '@/components/admin/paginacion';
import { usePaginacion } from '@/hooks/use-paginacion';

// Radix Select no admite value="" en sus items.
const TODAS = 'todas';

interface Props {
  asignaturas: AsignaturaConCarreras[];
  carreras: Carrera[];
  carreraFiltro: string;
  permissions: string[];
}

export function AsignaturasClient({ asignaturas, carreras, carreraFiltro, permissions }: Props) {
  const router = useRouter();
  const { visibles, controles } = usePaginacion(asignaturas, carreraFiltro);
  const can = (slug: string) => permissions.includes(slug);
  const [filtrando, startTransition] = useTransition();
  const [dialogAbierto, setDialogAbierto] = useState(false);
  const [editando, setEditando] = useState<AsignaturaConCarreras | null>(null);
  const [cambiandoId, setCambiandoId] = useState<string | null>(null);
  // Remonta el formulario en cada apertura para que no queden valores de la anterior.
  const [formKey, setFormKey] = useState(0);

  function abrir(item: AsignaturaConCarreras | null) {
    setEditando(item);
    setFormKey((k) => k + 1);
    setDialogAbierto(true);
  }

  function filtrar(valor: string) {
    startTransition(() => {
      router.push(valor === TODAS ? '/admin/asignaturas' : `/admin/asignaturas?carrera=${valor}`);
    });
  }

  async function toggleActivo(item: AsignaturaConCarreras) {
    setCambiandoId(item.id);
    const result = item.activo
      ? await desactivarAsignaturaAction(item.id)
      : await activarAsignaturaAction(item.id);
    setCambiandoId(null);
    if (result.success) toast.success(item.activo ? 'Asignatura desactivada.' : 'Asignatura activada.');
    else toast.error(result.error);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Asignaturas</h1>
          <p className="text-sm text-muted-foreground">{asignaturas.length} asignaturas</p>
        </div>
        {can('asignaturas.create') && (
          <Button onClick={() => abrir(null)}>
            <Plus className="mr-2 size-4" />
            Nueva asignatura
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Select value={carreraFiltro || TODAS} onValueChange={filtrar} disabled={filtrando}>
          <SelectTrigger className="w-full sm:w-72" aria-label="Filtrar por carrera">
            <SelectValue placeholder="Todas las carreras" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODAS}>Todas las carreras</SelectItem>
            {carreras.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {filtrando && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead className="hidden md:table-cell">Carreras</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {asignaturas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                  <BookMarked className="mx-auto mb-2 size-8 opacity-40" />
                  No hay asignaturas {carreraFiltro ? 'en esta carrera' : 'registradas'}.
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono text-sm">{item.codigo}</TableCell>
                  <TableCell className="font-medium">{item.nombre}</TableCell>
                  <TableCell className="hidden max-w-md md:table-cell">
                    <CarrerasAsignadas asignatura={item} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.activo ? 'default' : 'secondary'}>
                      {item.activo ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-1 text-right">
                    {can('asignaturas.edit') && (
                      <Button variant="ghost" size="icon" onClick={() => abrir(item)} aria-label={`Editar ${item.nombre}`}>
                        <Pencil className="size-4" />
                      </Button>
                    )}
                    {can(item.activo ? 'asignaturas.deactivate' : 'asignaturas.edit') && (
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={cambiandoId === item.id}
                        onClick={() => toggleActivo(item)}
                        aria-label={item.activo ? `Desactivar ${item.nombre}` : `Activar ${item.nombre}`}
                      >
                        {cambiandoId === item.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : item.activo ? (
                          <PowerOff className="size-4 text-destructive" />
                        ) : (
                          <Power className="size-4" />
                        )}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion {...controles} />

      <AsignaturaDialog
        key={formKey}
        abierto={dialogAbierto}
        onOpenChange={setDialogAbierto}
        asignatura={editando}
        carreras={carreras}
      />
    </div>
  );
}

function AsignaturaDialog({
  abierto,
  onOpenChange,
  asignatura,
  carreras,
}: {
  abierto: boolean;
  onOpenChange: (open: boolean) => void;
  asignatura: AsignaturaConCarreras | null;
  carreras: Carrera[];
}) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AsignaturaInput>({
    resolver: zodResolver(asignaturaSchema),
    defaultValues: {
      codigo: asignatura?.codigo ?? '',
      nombre: asignatura?.nombre ?? '',
      esComun: asignatura?.esComun ?? false,
      carreraIds: asignatura?.carreras.map((c) => c.id) ?? [],
    },
  });

  const esComun = useWatch({ control, name: 'esComun' });
  // Carreras activas, mas las actuales aunque esten inactivas para no perderlas al editar.
  const actuales = new Set(asignatura?.carreras.map((c) => c.id));
  const opciones = carreras.filter((c) => c.activo || actuales.has(c.id));

  async function onSubmit(data: AsignaturaInput) {
    const result = asignatura
      ? await editarAsignaturaAction(asignatura.id, data)
      : await crearAsignaturaAction(data);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(asignatura ? 'Asignatura actualizada.' : 'Asignatura creada.');
    onOpenChange(false);
  }

  return (
    <Dialog open={abierto} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{asignatura ? 'Editar asignatura' : 'Nueva asignatura'}</DialogTitle>
            <DialogDescription>Marca “Común” si la llevan todas las carreras; si no, elige cuáles la llevan.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="asignatura-codigo">Código *</Label>
              <Input id="asignatura-codigo" placeholder="MAT-101" {...register('codigo')} aria-invalid={!!errors.codigo} />
              {errors.codigo && <p className="text-xs text-destructive">{errors.codigo.message}</p>}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="asignatura-nombre">Nombre *</Label>
              <Input id="asignatura-nombre" {...register('nombre')} aria-invalid={!!errors.nombre} />
              {errors.nombre && <p className="text-xs text-destructive">{errors.nombre.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="size-4 accent-primary" {...register('esComun')} />
              Común: la llevan todas las carreras
            </label>

            <fieldset disabled={esComun} className="space-y-1.5 disabled:opacity-50">
              <legend className="text-sm font-medium">Carreras que la llevan</legend>
              {opciones.length === 0 ? (
                <p className="text-xs text-muted-foreground">No hay carreras activas. Créalas primero en Carreras.</p>
              ) : (
                <Controller
                  control={control}
                  name="carreraIds"
                  render={({ field }) => (
                    <div className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
                      {opciones.map((c) => {
                        const marcada = field.value.includes(c.id);
                        return (
                          <label key={c.id} className="flex items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted">
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              checked={marcada}
                              onChange={() =>
                                field.onChange(
                                  marcada ? field.value.filter((id) => id !== c.id) : [...field.value, c.id]
                                )
                              }
                            />
                            <span className="truncate">
                              {c.nombre}
                              {!c.activo && ' (inactiva)'}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                />
              )}
              {errors.carreraIds && !esComun && (
                <p className="text-xs text-destructive">{errors.carreraIds.message}</p>
              )}
            </fieldset>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const MAX_VISIBLES = 3;

function CarrerasAsignadas({ asignatura }: { asignatura: AsignaturaConCarreras }) {
  if (asignatura.esComun) return <Badge variant="outline">Común</Badge>;
  if (asignatura.carreras.length === 0) return <span className="text-muted-foreground">—</span>;

  const visibles = asignatura.carreras.slice(0, MAX_VISIBLES);
  const resto = asignatura.carreras.length - visibles.length;
  return (
    <div className="flex flex-wrap gap-1" title={asignatura.carreras.map((c) => c.nombre).join(', ')}>
      {visibles.map((c) => (
        <Badge key={c.id} variant="secondary" className="font-normal">
          {c.nombre}
        </Badge>
      ))}
      {resto > 0 && <Badge variant="outline">+{resto}</Badge>}
    </div>
  );
}
