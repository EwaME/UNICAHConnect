import { Skeleton } from '@/components/ui/skeleton';

export default function LoadingPerfilTutor() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-[28rem] w-full rounded-xl" />
    </div>
  );
}
