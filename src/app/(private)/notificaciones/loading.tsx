import { Skeleton } from '@/components/ui/skeleton';

export default function NotificacionesLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <Skeleton className="h-8 w-48" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full" />
      ))}
    </div>
  );
}
