import { notFound } from 'next/navigation';
import { TripEditView } from '@/plugins/trips/admin';
import { getTrip, listPlaceOptions, listProvinces, listSpots } from '@/plugins/trips/shared/server';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, spots, provinces, places] = await Promise.all([
    getTrip(id),
    listSpots(),
    listProvinces(),
    listPlaceOptions(),
  ]);
  if (!trip) notFound();
  return <TripEditView trip={trip} spots={spots} provinces={provinces} places={places} />;
}
