import { Skeleton } from '@/components/ui/skeleton';

const PageSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Memuat halaman">
    <Skeleton className="h-8 w-48" />
    <div className="grid gap-4 sm:grid-cols-3">
      <Skeleton className="h-28" />
      <Skeleton className="h-28" />
      <Skeleton className="h-28" />
    </div>
    <Skeleton className="h-72" />
  </div>
);

export default PageSkeleton;
