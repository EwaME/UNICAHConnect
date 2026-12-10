import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, FileText, MapPin, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ResourceCard } from '@/components/resources/ResourceCard';
import { getCampusSeleccionado } from '@/lib/campus/seleccion';
import { buscarPublicaciones, buscarRecursos, LIMITE_POR_SECCION } from '@/lib/db/queries/busqueda';
import { busquedaSchema, MIN_BUSQUEDA } from '@/lib/validations/busqueda';

export const metadata: Metadata = { title: 'Buscar' };

const LARGO_EXTRACTO = 180;

function extracto(texto: string) {
  return texto.length > LARGO_EXTRACTO ? `${texto.slice(0, LARGO_EXTRACTO).trimEnd()}…` : texto;
}

export default async function BuscarPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const parsed = busquedaSchema.safeParse(q);
  const { campusId, campus } = await getCampusSeleccionado();
  const campusNombre = campus.find((c) => c.id === campusId)?.nombre ?? 'todos los campus';

  const [recursos, publicaciones] = parsed.success
    ? await Promise.all([buscarRecursos(parsed.data, campusId), buscarPublicaciones(parsed.data, campusId)])
    : [[], []];
  const sinResultados = parsed.success && recursos.length === 0 && publicaciones.length === 0;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Buscar</h1>
        <form action="/buscar" role="search" className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Recursos, asignaturas o publicaciones..."
              className="pl-9"
              minLength={MIN_BUSQUEDA}
              maxLength={100}
              aria-label="Texto a buscar"
              autoFocus
            />
          </div>
          <Button type="submit">Buscar</Button>
        </form>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3.5" />
          Resultados de {campusNombre}. Cambia el campus en la barra superior.
        </p>
      </div>

      {!parsed.success && (
        <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          {q.trim() ? `Escribe al menos ${MIN_BUSQUEDA} caracteres.` : 'Escribe qué estás buscando.'}
        </p>
      )}

      {sinResultados && (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-12 text-center">
          <Search className="size-8 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No encontramos nada para “{parsed.data}”</p>
          <p className="text-sm text-muted-foreground">Prueba con otras palabras o con “Todos los campus”.</p>
        </div>
      )}

      {recursos.length > 0 && (
        <section className="space-y-3">
          <Encabezado icono={BookOpen} titulo="Recursos" total={recursos.length} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recursos.map((recurso) => (
              <ResourceCard key={recurso.id} recurso={recurso} />
            ))}
          </div>
          {recursos.length === LIMITE_POR_SECCION && parsed.success && (
            <Link href={`/recursos?search=${encodeURIComponent(parsed.data)}`} className="text-sm font-medium text-brand-primary hover:underline">
              Ver todos los recursos con “{parsed.data}”
            </Link>
          )}
        </section>
      )}

      {publicaciones.length > 0 && (
        <section className="space-y-3">
          <Encabezado icono={FileText} titulo="Publicaciones" total={publicaciones.length} />
          <div className="space-y-2">
            {publicaciones.map((p) => (
              <Link key={p.id} href={`/feed/${p.id}`} className="block">
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="space-y-1 p-4">
                    {p.titulo && <h3 className="font-semibold">{p.titulo}</h3>}
                    <p className="text-sm text-muted-foreground">{extracto(p.contenido)}</p>
                    <p className="text-xs text-muted-foreground">
                      {[p.autorNombres && `${p.autorNombres} ${p.autorApellidos ?? ''}`.trim(), p.categoriaNombre, p.createdAt.toLocaleDateString('es-HN')]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Encabezado({ icono: Icono, titulo, total }: { icono: typeof Search; titulo: string; total: number }) {
  return (
    <h2 className="flex items-center gap-2 text-lg font-semibold">
      <Icono className="size-5 text-muted-foreground" />
      {titulo}
      <span className="text-sm font-normal text-muted-foreground">
        ({total === LIMITE_POR_SECCION ? `${total}+` : total})
      </span>
    </h2>
  );
}
