import { Suspense } from 'react';
import { requireModule } from '@/core/modules/server';
import { shareMeta } from '@/packages/seo';
import { ExplorerView } from '@/plugins/trips/explorer';
import { TripsSkeleton } from './loading';

export const metadata = shareMeta({
  title: 'Chuyến đi',
  description: 'Bản đồ những nơi đã đi và sắp đi.',
  path: '/chuyen-di',
  index: false,
});

export default async function Page() {
  await requireModule('trips');
  return (
    <Suspense fallback={<TripsSkeleton />}>
      <ExplorerView />
    </Suspense>
  );
}
