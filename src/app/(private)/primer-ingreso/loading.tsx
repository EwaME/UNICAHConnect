import { Skeleton } from '@/components/ui/skeleton';

export default function LoadingPrimerIngreso() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Skeleton className="h-8 w-48" />
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}
