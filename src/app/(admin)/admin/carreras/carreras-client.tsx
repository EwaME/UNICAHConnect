'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { GraduationCap, Loader2, Pencil, Plus, Power, PowerOff } from 'lucide-react';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { carreraSchema, type CarreraInput } from '@/lib/validations/catalogos';
import type { Carrera } from '@/lib/db/queries/catalogos';
import {
  activarCarreraAction,
  crearCarreraAction,
  desactivarCarreraAction,
  editarCarreraAction,
} from './actions';
import { Paginacion } from '@/components/admin/paginacion';
import { usePaginacion } from '@/hooks/use-paginacion';

interface Props {
  carreras: Carrera[];
  permissions: string[];
}

export function CarrerasClient({ carreras, permissions }: Props) {
  const { visibles, controles } = usePaginacion(carreras);
  const can = (slug: string) => permissions.includes(slug);
  const [dialogAbierto, setDialogAbierto] = useState(false);
  const [editando, setEditando] = useState<Carrera | null>(null);
  const [cambiandoId, setCambiandoId] = useState<string | null>(null);
  // Remonta el formulario en cada apertura para que no queden valores de la anterior.
  const [formKey, setFormKey] = useState(0);

  function abrir(item: Carrera | null) {
    setEditando(item);
    setFormKey((k) => k + 1);
    setDialogAbierto(true);
  }

  async function toggleActivo(item: Carrera) {
    setCambiandoId(item.id);
    const result = item.activo ? await desactivarCarreraAction(item.id) : await activarCarreraAction(item.id);
    setCambiandoId(null);
    if (result.success) toast.success(item.activo ? 'Carrera desactivada.' : 'Carrera activada.');
    else toast.error(result.error);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Carreras</h1>
          <p className="text-sm text-muted-foreground">{carreras.length} carreras registradas</p>
        </div>
        {can('carreras.create') && (
          <Button onClick={() => abrir(null)}>
            <Plus className="mr-2 size-4" />
            Nueva carrera
          </Button>
        )}
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead className="hidden sm:table-cell">Código</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {carreras.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                  <GraduationCap className="mx-auto mb-2 size-8 opacity-40" />
                  Todavía no hay carreras registradas.
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nombre}</TableCell>
                  <TableCell className="hidden sm:table-cell">{item.codigo ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={item.activo ? 'default' : 'secondary'}>
                      {item.activo ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-1 text-right">
                    {can('carreras.edit') && (
                      <Button variant="ghost" size="icon" onClick={() => abrir(item)} aria-label={`Editar ${item.nombre}`}>
                        <Pencil className="size-4" />
                      </Button>
                    )}
                    {can(item.activo ? 'carreras.deactivate' : 'carreras.edit') && (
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

      <CarreraDialog key={formKey} abierto={dialogAbierto} onOpenChange={setDialogAbierto} carrera={editando} />
    </div>
  );
}

function CarreraDialog({
  abierto,
  onOpenChange,
  carrera,
}: {
  abierto: boolean;
  onOpenChange: (open: boolean) => void;
  carrera: Carrera | null;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CarreraInput>({
    resolver: zodResolver(carreraSchema),
    defaultValues: { nombre: carrera?.nombre ?? '', codigo: carrera?.codigo ?? '' },
  });

  async function onSubmit(data: CarreraInput) {
    const result = carrera ? await editarCarreraAction(carrera.id, data) : await crearCarreraAction(data);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(carrera ? 'Carrera actualizada.' : 'Carrera creada.');
    onOpenChange(false);
  }

  return (
    <Dialog open={abierto} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{carrera ? 'Editar carrera' : 'Nueva carrera'}</DialogTitle>
            <DialogDescription>Las carreras agrupan asignaturas y clasifican los recursos.</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="carrera-nombre">Nombre *</Label>
            <Input id="carrera-nombre" {...register('nombre')} aria-invalid={!!errors.nombre} />
            {errors.nombre && <p className="text-xs text-destructive">{errors.nombre.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="carrera-codigo">Código</Label>
            <Input id="carrera-codigo" {...register('codigo')} aria-invalid={!!errors.codigo} />
            {errors.codigo && <p className="text-xs text-destructive">{errors.codigo.message}</p>}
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
