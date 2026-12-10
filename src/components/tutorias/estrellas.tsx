import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  promedio: number | null;
  total?: number;
  className?: string;
};

export function Estrellas({ promedio, total, className }: Props) {
  if (promedio === null || total === 0) {
    return <span className={cn('text-xs text-muted-foreground', className)}>Sin valoraciones</span>;
  }

  return (
    <span
      className={cn('inline-flex items-center gap-1 text-sm', className)}
      aria-label={`${promedio} de 5 estrellas`}
    >
      <Star className="size-4 fill-amber-400 text-amber-400" />
      <span className="font-medium">{promedio.toFixed(1)}</span>
      {total !== undefined && <span className="text-muted-foreground">({total})</span>}
    </span>
  );
}

export function EstrellasFijas({ valor }: { valor: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${valor} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn('size-3.5', n <= valor ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30')}
        />
      ))}
    </span>
  );
}
