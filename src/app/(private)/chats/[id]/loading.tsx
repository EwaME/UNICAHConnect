import { Skeleton } from '@/components/ui/skeleton';

export default function LoadingSala() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-[55vh] w-full rounded-2xl" />
    </div>
  );
}
