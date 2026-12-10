'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const MARK = '#F48FB1';

const WIDTH = 480;
const HEIGHT = 220;
const PADDING_BOTTOM = 40;
// Margen lateral: evita que las etiquetas de los extremos se corten.
const MARGIN_X = 20;
const PADDING_TOP = 24;
const CHART_H = HEIGHT - PADDING_BOTTOM - PADDING_TOP;

function roundedTopBarPath(x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, h);
  return `M${x},${y + h} L${x},${y + radius} Q${x},${y} ${x + radius},${y} L${x + w - radius},${y} Q${x + w},${y} ${x + w},${y + radius} L${x + w},${y + h} Z`;
}

/** Parte la etiqueta en hasta 2 líneas para que quepa en su columna. */
function partirEtiqueta(texto: string, max: number): string[] {
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of texto.split(' ')) {
    if (actual && `${actual} ${palabra}`.length > max) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = actual ? `${actual} ${palabra}` : palabra;
    }
  }
  lineas.push(actual);
  return lineas.slice(0, 2);
}

type PublicacionesPorCategoriaDatum = { categoria: string | null; total: number };

export function PublicacionesPorCategoriaChart({ data }: { data: PublicacionesPorCategoriaDatum[] }) {
  const [hover, setHover] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">Publicaciones por categoria</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Aun no hay publicaciones registradas.</p>
        </CardContent>
      </Card>
    );
  }

  const maxValor = Math.max(1, ...data.map((d) => d.total));
  const slot = WIDTH / data.length;
  const barWidth = Math.min(24, slot * 0.5);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">Publicaciones por categoria</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label="Publicaciones por categoria">
            <line
              x1={0}
              y1={HEIGHT - PADDING_BOTTOM}
              x2={WIDTH}
              y2={HEIGHT - PADDING_BOTTOM}
              className="stroke-border"
              strokeWidth={1}
            />
            {data.map((d, i) => {
              const barHeight = (d.total / maxValor) * (CHART_H - 20);
              const x = i * slot + (slot - barWidth) / 2;
              const y = HEIGHT - PADDING_BOTTOM - barHeight;
              const isHover = hover === i;
              return (
                <g key={d.categoria ?? i}>
                  <path
                    d={roundedTopBarPath(x, y, barWidth, barHeight, 4)}
                    fill={MARK}
                    opacity={isHover ? 1 : 0.85}
                  />
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    className="fill-foreground text-[11px] font-medium"
                  >
                    {d.total}
                  </text>
                  <text
                    x={i * slot + slot / 2}
                    y={HEIGHT - PADDING_BOTTOM + 14}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[9px]"
                  >
                    <title>{d.categoria ?? 'Sin categoria'}</title>
                    {partirEtiqueta(d.categoria ?? 'Sin categoria', Math.floor(slot / 5.5)).map((linea, j) => (
                      <tspan key={j} x={i * slot + slot / 2} dy={j === 0 ? 0 : 11}>
                        {linea}
                      </tspan>
                    ))}
                  </text>
                  <rect
                    x={i * slot}
                    y={0}
                    width={slot}
                    height={HEIGHT - PADDING_BOTTOM}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  />
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background shadow-md"
              style={{
                left: `${((hover + 0.5) / data.length) * 100}%`,
                top: `${(1 - data[hover].total / maxValor) * ((CHART_H - 20) / HEIGHT) * 100 + (PADDING_TOP / HEIGHT) * 100 - 4}%`,
              }}
            >
              <span className="font-semibold">{data[hover].total}</span> {data[hover].categoria ?? 'Sin categoria'}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

type ActividadDiaDatum = { dia: string; valor: number };

export function ActividadSemanaChart({ data }: { data: ActividadDiaDatum[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const maxValor = Math.max(1, ...data.map((d) => d.valor));
  const stepX = (WIDTH - 2 * MARGIN_X) / (data.length - 1);

  const points = data.map((d, i) => ({
    x: MARGIN_X + i * stepX,
    y: PADDING_TOP + (1 - d.valor / maxValor) * (CHART_H - 10),
  }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  const areaPath = `${linePath} L${points[points.length - 1].x},${HEIGHT - PADDING_BOTTOM} L${points[0].x},${HEIGHT - PADDING_BOTTOM} Z`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Publicaciones de la ultima semana
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="w-full"
            role="img"
            aria-label="Publicaciones de la ultima semana"
          >
            <line
              x1={0}
              y1={HEIGHT - PADDING_BOTTOM}
              x2={WIDTH}
              y2={HEIGHT - PADDING_BOTTOM}
              className="stroke-border"
              strokeWidth={1}
            />
            <path d={areaPath} fill={MARK} opacity={0.1} stroke="none" />
            <path d={linePath} fill="none" stroke={MARK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {points.map((p, i) => {
              const isHover = hover === i;
              return (
                <g key={`${data[i].dia}-${i}`}>
                  {isHover && (
                    <line
                      x1={p.x}
                      y1={PADDING_TOP}
                      x2={p.x}
                      y2={HEIGHT - PADDING_BOTTOM}
                      className="stroke-border"
                      strokeWidth={1}
                    />
                  )}
                  <circle cx={p.x} cy={p.y} r={isHover ? 6 : 5} fill="white" />
                  <circle cx={p.x} cy={p.y} r={isHover ? 5 : 4} fill={MARK} />
                  <text
                    x={p.x}
                    y={HEIGHT - PADDING_BOTTOM + 16}
                    textAnchor="middle"
                    className={cn('text-[10px]', isHover ? 'fill-foreground font-medium' : 'fill-muted-foreground')}
                  >
                    {data[i].dia}
                  </text>
                  <rect
                    x={p.x - stepX / 2}
                    y={0}
                    width={stepX}
                    height={HEIGHT - PADDING_BOTTOM}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  />
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background shadow-md"
              style={{
                left: `${(points[hover].x / WIDTH) * 100}%`,
                top: `${(points[hover].y / HEIGHT) * 100 - 4}%`,
              }}
            >
              <span className="font-semibold">{data[hover].valor}</span> publicaciones
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
