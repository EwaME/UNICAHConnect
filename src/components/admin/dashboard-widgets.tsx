import Link from 'next/link';
import { ArrowRight, CheckCircle2, type LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type Pendiente = { label: string; total: number; href: string; icon: LucideIcon };

export function PendientesPanel({ items }: { items: Pendiente[] }) {
  const activos = items.filter((i) => i.total > 0);

  return (
    <section aria-labelledby="pendientes-titulo" className="space-y-3">
      <h2 id="pendientes-titulo" className="text-sm font-semibold">
        Requiere tu atención
      </h2>
      {activos.length === 0 ? (
        <Card>
          <CardContent className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-green-600" />
            Todo al día, no hay nada pendiente.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {activos.map((i) => (
            <Link
              key={i.href + i.label}
              href={i.href}
              className="group flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 transition-colors hover:bg-amber-100"
            >
              <i.icon className="size-5 shrink-0 text-amber-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-2xl font-bold leading-none text-amber-950">{i.total}</span>
                <span className="mt-1 block text-xs text-amber-900">{i.label}</span>
              </span>
              <ArrowRight className="size-4 text-amber-700 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export type Kpi = { label: string; valor: number | string; detalle: string; href?: string; icon: LucideIcon };

export function KpiGrid({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
      {items.map((k) => {
        const contenido = (
          <Card className={cn('h-full', k.href && 'transition-shadow hover:shadow-md')}>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">{k.label}</p>
                <span className="rounded-lg bg-primary/10 p-1.5 text-primary">
                  <k.icon className="size-4" />
                </span>
              </div>
              <p className="text-3xl font-bold">{k.valor}</p>
              <p className="text-xs text-muted-foreground">{k.detalle}</p>
            </CardContent>
          </Card>
        );
        return k.href ? (
          <Link key={k.label} href={k.href}>
            {contenido}
          </Link>
        ) : (
          <div key={k.label}>{contenido}</div>
        );
      })}
    </div>
  );
}

export type FilaLista = { id: string; titulo: string; detalle?: string; extra?: string };

export function ListaPanel({
  titulo,
  filas,
  vacio,
  href,
}: {
  titulo: string;
  filas: FilaLista[];
  vacio: string;
  href?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-semibold">{titulo}</CardTitle>
        {href && (
          <Link href={href} className="text-xs font-medium text-primary hover:underline">
            Ver todo
          </Link>
        )}
      </CardHeader>
      <CardContent>
        {filas.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">{vacio}</p>
        ) : (
          <ul className="divide-y">
            {filas.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{f.titulo}</p>
                  {f.detalle && <p className="truncate text-xs text-muted-foreground">{f.detalle}</p>}
                </div>
                {f.extra && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{f.extra}</span>}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** Barras horizontales de una sola serie: las etiquetas largas se leen completas. */
export function BarrasPanel({ titulo, datos, unidad }: { titulo: string; datos: { etiqueta: string; valor: number }[]; unidad: string }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">{titulo}</CardTitle>
      </CardHeader>
      <CardContent>
        {datos.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Sin datos todavía.</p>
        ) : (
          <ul className="space-y-2.5">
            {datos.map((d) => (
              <li key={d.etiqueta} title={`${d.etiqueta}: ${d.valor} ${unidad}`} className="group">
                <div className="mb-1 flex justify-between gap-2 text-xs">
                  <span className="truncate text-muted-foreground group-hover:text-foreground">{d.etiqueta}</span>
                  <span className="font-medium tabular-nums">{d.valor}</span>
                </div>
                <div className="h-2 rounded-r bg-muted">
                  <div
                    className="h-2 rounded-r bg-primary/85 group-hover:bg-primary"
                    style={{ width: `${(d.valor / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
