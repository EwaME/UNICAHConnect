'use client';

import { cn } from '@/lib/utils';

function getScore(value: string): number {
  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  if (value.length >= 12) score++;
  return score;
}

type Level = 'vacia' | 'debil' | 'media' | 'segura';

function getLevel(score: number, length: number): Level {
  if (length === 0) return 'vacia';
  if (score <= 1) return 'debil';
  if (score <= 3) return 'media';
  return 'segura';
}

const CONFIG: Record<Exclude<Level, 'vacia'>, { label: string; color: string; width: string }> = {
  debil:  { label: 'Débil',   color: 'bg-red-500',    width: 'w-1/3' },
  media:  { label: 'Media',   color: 'bg-yellow-400', width: 'w-2/3' },
  segura: { label: 'Segura',  color: 'bg-green-500',  width: 'w-full' },
};

export function PasswordStrength({ value }: { value: string }) {
  const level = getLevel(getScore(value), value.length);
  if (level === 'vacia') return null;

  const cfg = CONFIG[level];

  return (
    <div className="space-y-1">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full transition-all duration-300', cfg.color, cfg.width)}
        />
      </div>
      <p className={cn('text-xs font-medium', {
        'text-red-500':    level === 'debil',
        'text-yellow-500': level === 'media',
        'text-green-600':  level === 'segura',
      })}>
        Contraseña {cfg.label}
      </p>
    </div>
  );
}
