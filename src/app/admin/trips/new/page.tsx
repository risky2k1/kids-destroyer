import { Suspense } from 'react';
import { FormSkeleton } from '@/core/ui/PageSkeletons';
import { TripEditView } from '@/plugins/trips/admin';
import { listPlaceOptions, listProvinces, listSpots } from '@/plugins/trips/shared/server';

async function NewTripContent() {
  const [spots, provinces, places] = await Promise.all([
    listSpots(),
    listProvinces(),
    listPlaceOptions(),
  ]);
  return <TripEditView trip={null} spots={spots} provinces={provinces} places={places} />;
}

export default function Page() {
  return (
    <Suspense fallback={<FormSkeleton fields={6} />}>
      <NewTripContent />
    </Suspense>
  );
}
