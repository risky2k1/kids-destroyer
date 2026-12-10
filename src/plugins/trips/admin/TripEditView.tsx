import { Route } from 'lucide-react';
import { PageHeader } from '@/core/ui/PageHeader';
import { TRIPS_PATHS, type Province, type Spot, type Trip } from '@/plugins/trips/shared';
import { TripForm } from './components/TripForm';

export function TripEditView({
  trip,
  spots,
  provinces,
}: {
  trip: Trip | null;
  spots: Spot[];
  provinces: Province[];
}) {
  return (
    <>
      <PageHeader
        icon={Route}
        title={trip ? trip.title : 'Thêm chuyến'}
        crumbs={[{ href: TRIPS_PATHS.admin, label: 'Chuyến đi' }]}
      />
      <div className="p-3">
        <TripForm key={trip?.id ?? 'new'} trip={trip} spots={spots} provinces={provinces} />
      </div>
    </>
  );
}
