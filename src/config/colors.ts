/**
 * Paleta de marca del proyecto. Fuente canonica para TypeScript.
 * Debe reflejarse en src/app/globals.css dentro de @theme (--color-brand-*),
 * unica fuente real en build de Tailwind v4.
 *
 * Los tokens de shadcn (bg-background, bg-primary, bg-muted, etc) ya cubren
 * el panel admin (UI funcional, neutral). Esta paleta es solo para el sitio
 * publico / marketing, donde se necesita identidad de marca.
 */
export const colors = {
  brand: {
    primary: '#003A8C',
    primaryHover: '#1D4ED8',
    secondary: '#F8FAFC',
    gold: '#F4B400',
  },
  feedback: {
    success: '#22C55E',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#0EA5E9',
  },
} as const;
