import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, BookOpen } from 'lucide-react';
import { getResources, getFeaturedResources, getResourceCategories } from '@/lib/db/queries/resources';
import { ResourceCard } from '@/components/resources/ResourceCard';
import { ResourceFilters } from '@/components/resources/ResourceFilters';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Recursos' };

type SearchParams = { categoryId?: string; search?: string };

export default async function RecursosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const [recursos, destacados, categorias] = await Promise.all([
    getResources({ categoryId: params.categoryId, search: params.search }),
    params.categoryId || params.search ? Promise.resolve([]) : getFeaturedResources(),
    getResourceCategories(),
  ]);

  const categoriaPorId = new Map(categorias.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Recursos académicos</h1>
          <p className="text-sm text-muted-foreground">Material compartido por la comunidad UNICAH</p>
        </div>
        <Button asChild>
          <Link href="/recursos/subir">
            <Plus className="mr-2 size-4" />
            Subir recurso
          </Link>
        </Button>
      </div>

      <ResourceFilters categorias={categorias} />

      {destacados.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Recursos destacados</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {destacados.map((recurso) => (
              <ResourceCard
                key={recurso.id}
                recurso={recurso}
                categoriaNombre={recurso.categoryId ? categoriaPorId.get(recurso.categoryId) : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {recursos.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center">
          <BookOpen className="size-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No hay recursos por aquí todavía</p>
          <p className="text-sm text-muted-foreground">Sé el primero en compartir material con tus compañeros.</p>
        </div>
      ) : (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Todos los recursos</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recursos.map((recurso) => (
              <ResourceCard
                key={recurso.id}
                recurso={recurso}
                categoriaNombre={recurso.categoryId ? categoriaPorId.get(recurso.categoryId) : undefined}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
