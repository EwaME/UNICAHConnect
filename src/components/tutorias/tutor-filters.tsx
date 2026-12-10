'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DIAS_SEMANA } from '@/lib/helpers/tutorias';

type Props = { asignaturas: { id: string; codigo: string; nombre: string }[] };

export function TutorFilters({ asignaturas }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [busqueda, setBusqueda] = useState(searchParams.get('q') ?? '');

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'all') params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`);
  }

  // Espera a que el usuario deje de escribir para no navegar en cada tecla.
  useEffect(() => {
    if (busqueda === (searchParams.get('q') ?? '')) return;
    const t = setTimeout(() => setParam('q', busqueda.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre, asignatura o código..."
          value={busqueda}
          className="pl-9"
          aria-label="Buscar tutores"
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <Select defaultValue={searchParams.get('asignatura') ?? 'all'} onValueChange={(v) => setParam('asignatura', v)}>
        <SelectTrigger className="w-full lg:w-60" aria-label="Asignatura">
          <SelectValue placeholder="Asignatura" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas las asignaturas</SelectItem>
          {asignaturas.map((a) => (
            <SelectItem key={a.id} value={a.id}>
              {a.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select defaultValue={searchParams.get('dia') ?? 'all'} onValueChange={(v) => setParam('dia', v)}>
        <SelectTrigger className="w-full lg:w-40" aria-label="Día disponible">
          <SelectValue placeholder="Día" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Cualquier día</SelectItem>
          {Object.entries(DIAS_SEMANA).map(([num, nombre]) => (
            <SelectItem key={num} value={num}>
              {nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
