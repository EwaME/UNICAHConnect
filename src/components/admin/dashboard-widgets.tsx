import Link from 'next/link';
import { ArrowRight, ArrowUpRight, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type Kpi = {
  label: string;
  valor: number;
  detalle: string;
  href: string;
  cambio?: number | null;
  serie?: { etiqueta: string; valor: number }[];
};

/** Franja de numeros separada por lineas; el primero es el principal y va mucho mas grande. */
export function KpiStrip({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-y-4 border-y py-4 sm:flex sm:divide-x">
      {items.map((k, i) => (
        <Link
          key={k.label}
          href={k.href}
          className={cn('group flex items-end justify-between gap-4 sm:px-6 sm:first:pl-0 sm:last:pr-0', i === 0 ? 'sm:flex-[1.8]' : 'sm:flex-1')}
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground group-hover:text-primary">
              {k.label}
            </p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className={cn('font-bold leading-none tracking-tight', i === 0 ? 'text-5xl text-primary' : 'text-3xl')}>
                {k.valor.toLocaleString('es-HN')}
              </span>
              {k.cambio != null && (
                <span className={cn('flex items-center gap-0.5 text-xs font-semibold', k.cambio >= 0 ? 'text-green-700' : 'text-red-700')}>
                  {k.cambio >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                  {Math.abs(k.cambio)}%
                </span>
              )}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">{k.detalle}</p>
          </div>
          {k.serie && <MiniColumnas datos={k.serie} />}
        </Link>
      ))}
    </div>
  );
}

function MiniColumnas({ datos }: { datos: { etiqueta: string; valor: number }[] }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div
      className="hidden h-14 items-end gap-1 xl:flex"
      role="img"
      aria-label={`Usuarios nuevos por mes: ${datos.map((d) => `${d.etiqueta} ${d.valor}`).join(', ')}`}
    >
      {datos.map((d, i) => (
        <span
          key={d.etiqueta}
          title={`${d.etiqueta}: ${d.valor} nuevos`}
          className={cn('w-2.5 rounded-t-sm', i === datos.length - 1 ? 'bg-primary' : 'bg-primary/30')}
          style={{ height: `${Math.max(4, (d.valor / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export function Panel({ titulo, href, enlace = 'Ver todo', children }: { titulo: string; href: string; enlace?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{titulo}</h2>
        <Link href={href} className="flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-primary">
          {enlace} <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      {children}
    </section>
  );
}

const iniciales = (nombre: string) =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

export type Fila = { id: string; titulo: string; detalle: string; extra?: string; avatar?: string; progreso?: number };

export function Filas({ filas, vacio }: { filas: Fila[]; vacio: string }) {
  if (filas.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{vacio}</p>;
  return (
    <ul className="divide-y">
      {filas.map((f) => (
        <li key={f.id} className="flex items-center gap-3 py-2 last:pb-0">
          {f.avatar && (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
              {iniciales(f.avatar)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{f.titulo}</p>
            <p className="truncate text-xs text-muted-foreground">{f.detalle}</p>
          </div>
          {f.extra && (
            <span className="w-20 shrink-0 text-right text-xs font-medium tabular-nums">
              {f.extra}
              {f.progreso !== undefined && (
                <span className="mt-1 block h-1 rounded-full bg-muted">
                  <span className="block h-1 rounded-full bg-primary" style={{ width: `${Math.min(100, f.progreso)}%` }} />
                </span>
              )}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export type Pendiente = { label: string; total: number; href: string; icon: LucideIcon };

export function Atencion({ items }: { items: Pendiente[] }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">Requiere tu atención</h2>
      <ul className="mt-1 divide-y">
        {items.map((i) => (
          <li key={i.label}>
            <Link href={i.href} className="group flex items-center gap-2.5 py-2.5 text-sm">
              <span className={cn('size-1.5 rounded-full', i.total > 0 ? 'bg-amber-500' : 'bg-border')} />
              <i.icon className="size-4 text-muted-foreground" />
              <span className="flex-1 truncate group-hover:text-primary">{i.label}</span>
              <span className={cn('font-bold tabular-nums', i.total > 0 ? 'text-amber-700' : 'text-muted-foreground')}>{i.total}</span>
              <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Proporciones({ titulo, datos }: { titulo: string; datos: { etiqueta: string; porcentaje: number }[] }) {
  return (
    <div className="border-t pt-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{titulo}</h3>
      <ul className="mt-2 space-y-1.5">
        {datos.map((d) => (
          <li key={d.etiqueta} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-2 text-xs">
            <span className="truncate text-muted-foreground">{d.etiqueta}</span>
            <span className="h-1.5 rounded-full bg-muted">
              <span className="block h-1.5 rounded-full bg-primary" style={{ width: `${d.porcentaje}%` }} />
            </span>
            <span className="text-right font-medium tabular-nums">{d.porcentaje}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TIPOS_ACCION = [
  { verbos: ['CREAR', 'SUBIR'], label: 'Creación', clase: 'bg-green-50 text-green-800' },
  { verbos: ['APROBAR', 'ACEPTAR', 'ACTIVAR', 'COMPLETAR', 'RESTAURAR'], label: 'Aprobación', clase: 'bg-blue-50 text-blue-800' },
  { verbos: ['DESACTIVAR', 'BORRAR', 'RETIRAR', 'RECHAZAR', 'CANCELAR', 'DESCARTAR'], label: 'Baja', clase: 'bg-red-50 text-red-800' },
];
const OTRA_ACCION = { label: 'Actualización', clase: 'bg-amber-50 text-amber-800' };

export function Auditoria({ filas }: { filas: { id: string; accion: string; entidad: string | null; fecha: string }[] }) {
  return (
    <div className="border-t pt-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Auditorías recientes</h3>
        <Link href="/admin/auditorias" className="flex items-center gap-0.5 text-xs text-muted-foreground hover:text-primary">
          Ver todas <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
      {filas.length === 0 && <p className="py-3 text-xs text-muted-foreground">Sin movimientos registrados.</p>}
      <ul className="mt-1 divide-y">
        {filas.map((f) => {
          const tipo = TIPOS_ACCION.find((t) => t.verbos.includes(f.accion.split('_')[0])) ?? OTRA_ACCION;
          const texto = f.accion.charAt(0) + f.accion.slice(1).toLowerCase().replaceAll('_', ' ');
          return (
            <li key={f.id} className="py-2 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', tipo.clase)}>{tipo.label}</span>
                <span className="text-[11px] text-muted-foreground">{f.fecha}</span>
              </div>
              <p className="mt-1 truncate text-xs">{f.entidad ? `${texto}: ${f.entidad}` : texto}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
