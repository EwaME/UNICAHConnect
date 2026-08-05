'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EVENTO_CATEGORIAS } from '@/lib/validations/eventos';

export function EventFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'all') params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar eventos..."
          defaultValue={searchParams.get('search') ?? ''}
          className="pl-9"
          onChange={(e) => setParam('search', e.target.value)}
        />
      </div>

      <Select defaultValue={searchParams.get('category') ?? 'all'} onValueChange={(v) => setParam('category', v)}>
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="Categoría" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas las categorías</SelectItem>
          {EVENTO_CATEGORIAS.map((c) => (
            <SelectItem key={c} value={c}>
              {c}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select defaultValue={searchParams.get('when') ?? 'upcoming'} onValueChange={(v) => setParam('when', v)}>
        <SelectTrigger className="w-full sm:w-40">
          <SelectValue placeholder="Cuándo" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="upcoming">Próximos</SelectItem>
          <SelectItem value="all">Todos</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
