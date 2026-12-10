import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, BookOpen } from 'lucide-react';
import { getResources, getFeaturedResources, getResourceCategories } from '@/lib/db/queries/resources';
import { ResourceCard } from '@/components/resources/ResourceCard';
import { ResourceFilters } from '@/components/resources/ResourceFilters';
import { Button } from '@/components/ui/button';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';
import { listarAsignaturas, listarCarreras } from '@/lib/db/queries/catalogos';
import { catalogoIdSchema } from '@/lib/validations/catalogos';
import { esFormatoRecurso } from '@/lib/helpers/formato-recurso';

export const metadata: Metadata = { title: 'Recursos' };

type SearchParams = {
  categoryId?: string;
  carreraId?: string;
  asignaturaId?: string;
  formato?: string;
  search?: string;
};

const idValido = (valor?: string) => (catalogoIdSchema.safeParse(valor).success ? valor : undefined);

export default async function RecursosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { campusId } = await getCampusSeleccionado();

  const filtros = {
    categoryId: idValido(params.categoryId),
    carreraId: idValido(params.carreraId),
    asignaturaId: idValido(params.asignaturaId),
    formato: esFormatoRecurso(params.formato) ? params.formato : undefined,
    search: params.search?.slice(0, 100),
  };
  const hayFiltros = Object.values(filtros).some(Boolean);

  const [recursos, destacados, categorias, carreras, asignaturas] = await Promise.all([
    getResources({ ...filtros, campusId }),
    hayFiltros ? Promise.resolve([]) : getFeaturedResources(6, campusId),
    getResourceCategories(),
    listarCarreras(true),
    listarAsignaturas({ soloActivas: true }),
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
            Publicar recurso
          </Link>
        </Button>
      </div>

      <ResourceFilters
        categorias={categorias}
        carreras={carreras.map(({ id, nombre }) => ({ id, nombre }))}
        asignaturas={asignaturas}
      />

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
          <p className="font-medium text-muted-foreground">
            {hayFiltros ? 'Ningún recurso coincide con los filtros' : 'No hay recursos por aquí todavía'}
          </p>
          <p className="text-sm text-muted-foreground">
            {hayFiltros
              ? 'Prueba con otros filtros o cambia el campus en la barra superior.'
              : 'Sé el primero en compartir material con tus compañeros.'}
          </p>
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
