'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FORMATOS_RECURSO } from '@/lib/helpers/formato-recurso';
import type { ResourceCategory } from '@/lib/db/queries/resources';
import type { AsignaturaConCarreras } from '@/lib/db/queries/catalogos';

const TODOS = 'all';
const ESPERA_BUSQUEDA_MS = 350;

type Props = {
  categorias: ResourceCategory[];
  carreras: { id: string; nombre: string }[];
  asignaturas: AsignaturaConCarreras[];
};

export function ResourceFilters({ categorias, carreras, asignaturas }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [busqueda, setBusqueda] = useState(searchParams.get('search') ?? '');

  const carreraId = searchParams.get('carreraId') ?? '';
  const asignaturasDisponibles = carreraId
    ? asignaturas.filter((a) => a.esComun || a.carreras.some((c) => c.id === carreraId))
    : asignaturas;

  function setParams(cambios: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(cambios)) {
      if (value && value !== TODOS) params.set(key, value);
      else params.delete(key);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  useEffect(() => {
    if (busqueda === (searchParams.get('search') ?? '')) return;
    const t = setTimeout(() => setParams({ search: busqueda.trim() }), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(t);
    // Solo debe reaccionar a lo que escribe el usuario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  function cambiarCarrera(valor: string) {
    const asignaturaActual = asignaturas.find((a) => a.id === searchParams.get('asignaturaId'));
    const compatible =
      valor === TODOS || !asignaturaActual || asignaturaActual.esComun || asignaturaActual.carreras.some((c) => c.id === valor);
    setParams({ carreraId: valor, ...(compatible ? {} : { asignaturaId: '' }) });
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por título, descripción o asignatura..."
          value={busqueda}
          className="pl-9"
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar recursos"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Select value={carreraId || TODOS} onValueChange={cambiarCarrera}>
          <SelectTrigger aria-label="Filtrar por carrera">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas las carreras</SelectItem>
            {carreras.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={searchParams.get('asignaturaId') ?? TODOS}
          onValueChange={(v) => setParams({ asignaturaId: v })}
        >
          <SelectTrigger aria-label="Filtrar por asignatura">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas las asignaturas</SelectItem>
            {asignaturasDisponibles.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.codigo} · {a.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={searchParams.get('formato') ?? TODOS} onValueChange={(v) => setParams({ formato: v })}>
          <SelectTrigger aria-label="Filtrar por formato">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los formatos</SelectItem>
            {Object.entries(FORMATOS_RECURSO).map(([valor, label]) => (
              <SelectItem key={valor} value={valor}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={searchParams.get('categoryId') ?? TODOS}
          onValueChange={(v) => setParams({ categoryId: v })}
        >
          <SelectTrigger aria-label="Filtrar por tipo de material">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todo tipo de material</SelectItem>
            {categorias.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
