import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

type Props = { pagina: number; total: number } & (
  | { ruta: string; onCambiar?: never } // paginación en el servidor, por URL
  | { onCambiar: (pagina: number) => void; ruta?: never } // paginación en el cliente
);

export function Paginacion({ pagina, total, ruta, onCambiar }: Props) {
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (total <= POR_PAGINA && pagina === 1) return null;

  const actual = Math.min(pagina, paginas);
  const boton = (destino: number, etiqueta: string, icono: React.ReactNode) => {
    const deshabilitado = destino < 1 || destino > paginas;
    if (ruta && !deshabilitado) {
      return (
        <Button variant="outline" size="icon" asChild>
          <Link href={`${ruta}?pagina=${destino}`} aria-label={etiqueta}>
            {icono}
          </Link>
        </Button>
      );
    }
    return (
      <Button variant="outline" size="icon" disabled={deshabilitado} onClick={onCambiar && (() => onCambiar(destino))} aria-label={etiqueta}>
        {icono}
      </Button>
    );
  };

  return (
    <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Paginación">
      <p className="text-sm text-muted-foreground">
        {desplazamiento(actual) + 1}–{Math.min(actual * POR_PAGINA, total)} de {total}
      </p>
      <div className="flex items-center gap-2">
        {boton(actual - 1, 'Página anterior', <ChevronLeft className="size-4" />)}
        <span className="text-sm tabular-nums">
          Página {actual} de {paginas}
        </span>
        {boton(actual + 1, 'Página siguiente', <ChevronRight className="size-4" />)}
      </div>
    </nav>
  );
}
