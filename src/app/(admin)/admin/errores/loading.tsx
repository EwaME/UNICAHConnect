import { Skeleton } from '@/components/ui/skeleton';

export default function ErroresLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
