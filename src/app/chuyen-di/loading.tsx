import { Skeleton } from '@/themes/neobrutal/ui/skeleton';

export function TripsSkeleton() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 bg-background px-4 py-6">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="aspect-[3/4] w-full" />
      <Skeleton className="h-11 w-full" />
    </main>
  );
}

export default TripsSkeleton;
