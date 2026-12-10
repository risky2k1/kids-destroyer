import { Suspense } from 'react';
import { TableSkeleton } from '@/core/ui/PageSkeletons';
import { TripsAdminView } from '@/plugins/trips/admin';
import { listProvinces, listTrips } from '@/plugins/trips/shared/server';

async function TripsContent() {
  const [trips, provinces] = await Promise.all([listTrips(), listProvinces()]);
  return <TripsAdminView trips={trips} provinces={provinces} />;
}

export default function Page() {
  return (
    <Suspense fallback={<TableSkeleton columns={5} rows={6} />}>
      <TripsContent />
    </Suspense>
  );
}
