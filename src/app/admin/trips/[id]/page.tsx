import { notFound } from 'next/navigation';
import { TripEditView } from '@/plugins/trips/admin';
import { getTrip, listProvinces, listSpots } from '@/plugins/trips/shared/server';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, spots, provinces] = await Promise.all([getTrip(id), listSpots(), listProvinces()]);
  if (!trip) notFound();
  return <TripEditView trip={trip} spots={spots} provinces={provinces} />;
}
