/** Escapa los comodines de LIKE/ILIKE (% _ \) para buscar el texto literal del usuario. */
export function escapeLike(texto: string): string {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export function patronContiene(texto: string): string {
  return `%${escapeLike(texto.trim())}%`;
}
