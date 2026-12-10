'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, MapPin, Pencil, Plus, Power, PowerOff } from 'lucide-react';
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
import { campusSchema, type CampusInput } from '@/lib/validations/catalogos';
import type { Campus } from '@/lib/db/queries/catalogos';
import { activarCampusAction, crearCampusAction, desactivarCampusAction, editarCampusAction } from './actions';
import { Paginacion } from '@/components/admin/paginacion';
import { usePaginacion } from '@/hooks/use-paginacion';

interface Props {
  campus: Campus[];
  permissions: string[];
}

export function CampusClient({ campus, permissions }: Props) {
  const { visibles, controles } = usePaginacion(campus);
  const can = (slug: string) => permissions.includes(slug);
  const [dialogAbierto, setDialogAbierto] = useState(false);
  const [editando, setEditando] = useState<Campus | null>(null);
  const [cambiandoId, setCambiandoId] = useState<string | null>(null);
  // Remonta el formulario en cada apertura para que no queden valores de la anterior.
  const [formKey, setFormKey] = useState(0);

  function abrir(item: Campus | null) {
    setEditando(item);
    setFormKey((k) => k + 1);
    setDialogAbierto(true);
  }

  async function toggleActivo(item: Campus) {
    setCambiandoId(item.id);
    const result = item.activo ? await desactivarCampusAction(item.id) : await activarCampusAction(item.id);
    setCambiandoId(null);
    if (result.success) toast.success(item.activo ? 'Campus desactivado.' : 'Campus activado.');
    else toast.error(result.error);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Campus</h1>
          <p className="text-sm text-muted-foreground">{campus.length} campus registrados</p>
        </div>
        {can('campus.create') && (
          <Button onClick={() => abrir(null)}>
            <Plus className="mr-2 size-4" />
            Nuevo campus
          </Button>
        )}
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead className="hidden sm:table-cell">Ciudad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campus.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                  <MapPin className="mx-auto mb-2 size-8 opacity-40" />
                  Todavía no hay campus registrados.
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.nombre}</TableCell>
                  <TableCell className="hidden sm:table-cell">{item.ciudad ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={item.activo ? 'default' : 'secondary'}>
                      {item.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-1 text-right">
                    {can('campus.edit') && (
                      <Button variant="ghost" size="icon" onClick={() => abrir(item)} aria-label={`Editar ${item.nombre}`}>
                        <Pencil className="size-4" />
                      </Button>
                    )}
                    {can(item.activo ? 'campus.deactivate' : 'campus.edit') && (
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

      <CampusDialog
        key={formKey}
        abierto={dialogAbierto}
        onOpenChange={setDialogAbierto}
        campus={editando}
      />
    </div>
  );
}

function CampusDialog({
  abierto,
  onOpenChange,
  campus,
}: {
  abierto: boolean;
  onOpenChange: (open: boolean) => void;
  campus: Campus | null;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CampusInput>({
    resolver: zodResolver(campusSchema),
    defaultValues: { nombre: campus?.nombre ?? '', ciudad: campus?.ciudad ?? '' },
  });

  async function onSubmit(data: CampusInput) {
    const result = campus ? await editarCampusAction(campus.id, data) : await crearCampusAction(data);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(campus ? 'Campus actualizado.' : 'Campus creado.');
    onOpenChange(false);
  }

  return (
    <Dialog open={abierto} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{campus ? 'Editar campus' : 'Nuevo campus'}</DialogTitle>
            <DialogDescription>El campus aparece en el selector de contenido de todos los usuarios.</DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="campus-nombre">Nombre *</Label>
            <Input id="campus-nombre" {...register('nombre')} aria-invalid={!!errors.nombre} />
            {errors.nombre && <p className="text-xs text-destructive">{errors.nombre.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campus-ciudad">Ciudad</Label>
            <Input id="campus-ciudad" {...register('ciudad')} aria-invalid={!!errors.ciudad} />
            {errors.ciudad && <p className="text-xs text-destructive">{errors.ciudad.message}</p>}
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
