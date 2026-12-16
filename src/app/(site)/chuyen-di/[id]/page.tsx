import { notFound } from 'next/navigation';
import { requireModule } from '@/core/modules/server';
import { shareMeta } from '@/packages/seo';
import { TripDetailView } from '@/plugins/trips/explorer';
import { isMapTrip } from '@/plugins/trips/shared';
import { getTrip, listProvinces } from '@/plugins/trips/shared/server';

export const metadata = shareMeta({
  title: 'Chuyến đi',
  description: 'Bản đồ những nơi đã đi và sắp đi.',
  path: '/chuyen-di',
  index: false,
});

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireModule('trips');
  const { id } = await params;
  const [trip, provinces] = await Promise.all([getTrip(id), listProvinces()]);
  if (!trip || !isMapTrip(trip)) notFound();
  return <TripDetailView trip={trip} provinces={provinces} />;
}
