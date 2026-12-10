import { Skeleton } from '@/themes/neobrutal/ui/skeleton';

export function TripsSkeleton() {
  return (
    <main className="mx-auto flex h-dvh w-full max-w-6xl flex-col gap-4 overflow-hidden bg-background px-4 py-4 md:flex-row md:py-6">
      <div className="flex shrink-0 flex-col gap-4 md:w-[22rem]">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-11 w-full" />
      </div>
      <Skeleton className="min-h-0 flex-1" />
    </main>
  );
}

export default TripsSkeleton;
