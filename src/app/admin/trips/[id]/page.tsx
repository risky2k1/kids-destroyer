import { notFound } from 'next/navigation';
import { can } from '@/core/acl/access';
import { getCurrentUser } from '@/core/auth/session';
import { TripEditView } from '@/plugins/trips/admin';
import { getTrip, listPlaceOptions, listProvinces, listSpots } from '@/plugins/trips/shared/server';
import { getStoryEntry } from '@/plugins/trips/story/server';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [trip, spots, provinces, places] = await Promise.all([
    getTrip(id),
    listSpots(),
    listProvinces(),
    listPlaceOptions(),
  ]);
  if (!trip) notFound();
  const user = await getCurrentUser();
  const story =
    user && can(user, 'trips.story') ? { entry: await getStoryEntry(trip.id) } : undefined;
  return (
    <TripEditView trip={trip} spots={spots} provinces={provinces} places={places} story={story} />
  );
}
