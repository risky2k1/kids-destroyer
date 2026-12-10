import { Suspense } from 'react';
import { FormSkeleton } from '@/core/ui/PageSkeletons';
import { TripEditView } from '@/plugins/trips/admin';
import { listProvinces, listSpots } from '@/plugins/trips/shared/server';

async function NewTripContent() {
  const [spots, provinces] = await Promise.all([listSpots(), listProvinces()]);
  return <TripEditView trip={null} spots={spots} provinces={provinces} />;
}

export default function Page() {
  return (
    <Suspense fallback={<FormSkeleton fields={6} />}>
      <NewTripContent />
    </Suspense>
  );
}
