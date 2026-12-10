'use client';

import { useState } from 'react';
import { POR_PAGINA, desplazamiento } from '@/lib/helpers/paginacion';

/** Pagina una lista ya cargada. Al cambiar `filtro` vuelve a la primera página. */
export function usePaginacion<T>(items: T[], filtro = '') {
  const [estado, setEstado] = useState({ filtro, pagina: 1 });
  const paginas = Math.max(1, Math.ceil(items.length / POR_PAGINA));
  const pagina = Math.min(estado.filtro === filtro ? estado.pagina : 1, paginas);

  return {
    visibles: items.slice(desplazamiento(pagina), desplazamiento(pagina) + POR_PAGINA),
    controles: {
      pagina,
      total: items.length,
      onCambiar: (nueva: number) => setEstado({ filtro, pagina: nueva }),
    },
  };
}
