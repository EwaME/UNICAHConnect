'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

type Punto = { etiqueta: string; valor: number };
type Series = { dia: Punto[]; semana: Punto[]; mes: Punto[] };

const OPCIONES = [
  { clave: 'dia', label: 'Día' },
  { clave: 'semana', label: 'Semana' },
  { clave: 'mes', label: 'Mes' },
] as const;

/** Linea de actividad con selector de periodo; el valor aparece al pasar el mouse o enfocar. */
export function TendenciaChart({ series }: { series: Series }) {
  const [periodo, setPeriodo] = useState<keyof Series>('semana');
  const [activo, setActivo] = useState<number | null>(null);
  const datos = series[periodo];
  const max = Math.max(1, ...datos.map((d) => d.valor));
  // Cada punto va al centro de su columna, igual que las etiquetas y las zonas de hover.
  const x = (i: number) => ((i + 0.5) / datos.length) * 100;
  const y = (v: number) => 100 - (v / max) * 88 - 4;
  const linea = datos.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(d.valor)}`).join(' ');
  const sel = activo === null ? null : datos[activo];
  const suma = datos.reduce((a, d) => a + d.valor, 0);

  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Actividad de la comunidad</h2>
          <p className="mt-0.5 flex items-baseline gap-1.5" aria-live="polite">
            <span className="text-2xl font-bold tabular-nums">{sel ? sel.valor : suma}</span>
            <span className="text-xs text-muted-foreground">
              publicaciones y comentarios {sel ? `· ${sel.etiqueta}` : 'en el periodo'}
            </span>
          </p>
        </div>
        <div className="flex rounded-lg bg-muted p-0.5" role="group" aria-label="Periodo">
          {OPCIONES.map((o) => (
            <button
              key={o.clave}
              type="button"
              aria-pressed={periodo === o.clave}
              onClick={() => {
                setPeriodo(o.clave);
                setActivo(null);
              }}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors',
                periodo === o.clave && 'bg-card text-foreground shadow-xs'
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-2 h-[8.5rem]" onMouseLeave={() => setActivo(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full text-primary" aria-hidden>
          {[8, 52, 96].map((g) => (
            <line key={g} x1="0" x2="100" y1={g} y2={g} className="stroke-border" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`${linea} L${x(datos.length - 1)},96 L${x(0)},96 Z`} fill="currentColor" opacity="0.08" />
          <path d={linea} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {activo !== null && (
          <span
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-card"
            style={{ left: `${x(activo)}%`, top: `${y(datos[activo].valor)}%` }}
          />
        )}
        <div className="absolute inset-0 flex">
          {datos.map((d, i) => (
            <button
              key={d.etiqueta}
              type="button"
              className="flex-1 outline-none focus-visible:bg-primary/5"
              aria-label={`${d.etiqueta}: ${d.valor} publicaciones y comentarios`}
              onMouseEnter={() => setActivo(i)}
              onFocus={() => setActivo(i)}
              onBlur={() => setActivo(null)}
            />
          ))}
        </div>
      </div>
      <div className="mt-1 flex">
        {datos.map((d, i) => (
          <span
            key={d.etiqueta}
            className={cn(
              'flex-1 whitespace-nowrap text-center text-[10px] text-muted-foreground',
              datos.length > 8 && (datos.length - 1 - i) % 2 !== 0 && 'invisible'
            )}
          >
            {d.etiqueta}
          </span>
        ))}
      </div>
    </section>
  );
}
