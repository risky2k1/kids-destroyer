import { Route } from 'lucide-react';
import { PageHeader } from '@/core/ui/PageHeader';
import { TRIPS_PATHS, type Province, type Spot, type Trip } from '@/plugins/trips/shared';
import { StoryPanel, type StoryPanelEntry } from './components/StoryPanel';
import { TripForm } from './components/TripForm';

export function TripEditView({
  trip,
  spots,
  provinces,
  places,
  story,
}: {
  trip: Trip | null;
  spots: Spot[];
  provinces: Province[];
  places: { id: string; name: string }[];
  /** Left out when the user may not manage the story. */
  story?: { entry: StoryPanelEntry | null };
}) {
  return (
    <>
      <PageHeader
        icon={Route}
        title={trip ? trip.title : 'Thêm chuyến'}
        crumbs={[{ href: TRIPS_PATHS.admin, label: 'Chuyến đi' }]}
      />
      <TripForm
        key={trip?.id ?? 'new'}
        trip={trip}
        spots={spots}
        provinces={provinces}
        places={places}
      />
      {trip && story && <StoryPanel key={`story-${trip.id}`} trip={trip} entry={story.entry} />}
    </>
  );
}
