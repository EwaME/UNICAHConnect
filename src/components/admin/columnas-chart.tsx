'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Props = { titulo: string; unidad: string; datos: { etiqueta: string; valor: number }[] };

/** Columnas de una sola serie en el tiempo, con valor al pasar el mouse o enfocar. */
export function ColumnasChart({ titulo, unidad, datos }: Props) {
  const [activo, setActivo] = useState<number | null>(null);
  const max = Math.max(1, ...datos.map((d) => d.valor));
  const sel = activo === null ? null : datos[activo];
  const suma = datos.reduce((a, d) => a + d.valor, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">{titulo}</CardTitle>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {sel ? `${sel.etiqueta}: ${sel.valor} ${unidad}` : `${suma} ${unidad} en el periodo`}
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex h-40 items-stretch gap-1.5 border-b" onMouseLeave={() => setActivo(null)}>
          {datos.map((d, i) => (
            <button
              key={d.etiqueta}
              type="button"
              className="flex flex-1 flex-col justify-end rounded-t outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`${d.etiqueta}: ${d.valor} ${unidad}`}
              onMouseEnter={() => setActivo(i)}
              onFocus={() => setActivo(i)}
              onBlur={() => setActivo(null)}
            >
              <span
                className={cn('mx-auto w-full max-w-6 rounded-t bg-primary', activo !== null && activo !== i && 'opacity-40')}
                style={{ height: `${(d.valor / max) * 100}%` }}
              />
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1.5">
          {datos.map((d, i) => (
            <span
              key={d.etiqueta}
              className={cn(
                'flex-1 truncate text-center text-[10px] text-muted-foreground',
                // Con muchas columnas se alternan las etiquetas para que no se encimen.
                datos.length > 8 && i % 2 === 0 && 'invisible sm:visible'
              )}
            >
              {d.etiqueta}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
