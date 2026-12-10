'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Search,
  Users,
  MoreHorizontal,
  UserCheck,
  UserX,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Perfil } from '@/lib/db/queries/perfiles';
import type { RolUsuario } from '@/lib/db/schema';
import { ROL_LABEL, ROLES_ORDEN } from '@/lib/rbac/roles';
import {
  activarUsuarioAction,
  desactivarUsuarioAction,
  cambiarRolUsuarioAction,
} from './actions';
import { Paginacion } from '@/components/admin/paginacion';
import { usePaginacion } from '@/hooks/use-paginacion';

const ROL_VARIANT: Record<string, 'default' | 'secondary' | 'destructive'> = {
  estudiante: 'secondary',
  docente: 'default',
  moderador: 'default',
  admin: 'destructive',
};

interface Props {
  usuarios: Perfil[];
  total: number;
  busqueda: string;
  rolFiltro: string;
  currentUserId: string;
}

export function UsuariosClient({ usuarios, total, busqueda, rolFiltro, currentUserId }: Props) {
  const router = useRouter();
  const [q, setQ] = useState(busqueda);
  const { visibles, controles } = usePaginacion(usuarios, `${busqueda}|${rolFiltro}`);
  const [isPending, startTransition] = useTransition();

  function applyFilters(newQ: string, newRol: string) {
    const params = new URLSearchParams();
    if (newQ) params.set('q', newQ);
    if (newRol) params.set('rol', newRol);
    startTransition(() => {
      router.push(`/admin/usuarios?${params.toString()}`);
    });
  }

  async function handleToggleActivo(usuario: Perfil) {
    let result;
    if (usuario.activo) {
      const motivo = prompt(`Motivo de la suspensión de ${usuario.nombres} ${usuario.apellidos}:`);
      if (motivo === null) return;
      result = await desactivarUsuarioAction(usuario.id, motivo);
    } else {
      result = await activarUsuarioAction(usuario.id);
    }
    const label = usuario.activo ? 'desactivado' : 'activado';
    if (result.success) {
      toast.success(`Usuario ${label}.`);
    } else {
      toast.error(result.error);
    }
  }

  async function handleCambiarRol(id: string, rol: RolUsuario) {
    const result = await cambiarRolUsuarioAction(id, rol);
    if (result.success) {
      toast.success('Rol actualizado.');
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Usuarios</h1>
          <p className="text-sm text-muted-foreground">{total} usuarios registrados</p>
        </div>
        <Users className="size-8 text-muted-foreground" />
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre o correo..."
            className="pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters(q, rolFiltro)}
          />
        </div>
        <Select
          value={rolFiltro || 'todos'}
          onValueChange={(v) => applyFilters(q, v === 'todos' ? '' : v)}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Todos los roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los roles</SelectItem>
            {ROLES_ORDEN.map((rol) => (
              <SelectItem key={rol} value={rol}>
                {ROL_LABEL[rol]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          onClick={() => applyFilters(q, rolFiltro)}
          disabled={isPending}
        >
          Buscar
        </Button>
      </div>

      {/* Tabla */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead className="hidden md:table-cell">Carrera</TableHead>
              <TableHead className="hidden sm:table-cell">Año</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usuarios.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  No se encontraron usuarios.
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{u.nombres} {u.apellidos}</p>
                      <p className="text-xs text-muted-foreground">{u.correoInstitucional}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <span className="text-sm">{u.carrera ?? '—'}</span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="text-sm">{u.añoAcademico ?? '—'}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={ROL_VARIANT[u.rol]}>
                      {ROL_LABEL[u.rol]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.activo ? 'default' : 'secondary'}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={u.id === currentUserId}
                          title={u.id === currentUserId ? 'No puedes modificar tu propia cuenta' : undefined}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleToggleActivo(u)}>
                          {u.activo ? (
                            <>
                              <UserX className="mr-2 size-4" />
                              Desactivar
                            </>
                          ) : (
                            <>
                              <UserCheck className="mr-2 size-4" />
                              Activar
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                          Cambiar rol
                        </DropdownMenuLabel>
                        {ROLES_ORDEN.map((rol) => (
                          <DropdownMenuItem
                            key={rol}
                            disabled={u.rol === rol}
                            onClick={() => handleCambiarRol(u.id, rol)}
                          >
                            <ShieldCheck className="mr-2 size-4" />
                            {ROL_LABEL[rol]}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Paginacion {...controles} />
    </div>
  );
}
