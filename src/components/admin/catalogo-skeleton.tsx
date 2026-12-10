import { Skeleton } from '@/components/ui/skeleton';

/** Skeleton comun de las tablas de catalogos (campus, carreras, asignaturas). */
export function CatalogoSkeleton({ columnas = 3 }: { columnas?: number }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="rounded-lg border bg-card">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b p-4 last:border-0">
            {Array.from({ length: columnas }).map((__, j) => (
              <Skeleton key={j} className="h-4 flex-1" />
            ))}
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-8 w-8" />
          </div>
        ))}
      </div>
    </div>
  );
}
