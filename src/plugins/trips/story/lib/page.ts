import type { Story } from './entries';
import type { StoryItem, StoryPage, StoryPageItem } from './types';

const toPageItem = ({ trip, ...item }: StoryItem): StoryPageItem => ({
  ...item,
  trip: {
    id: trip.id,
    title: trip.title,
    kind: trip.kind,
    days: trip.days,
    startDate: trip.startDate,
    lead: trip.lead,
    notes: trip.notes,
    stops: trip.stops.map((s) => ({ spot: { name: s.spot.name }, activity: s.activity })),
    moments: trip.moments.map(({ at, label, placeName }) => ({ at, label, placeName })),
  },
});

/** Leaves the manager's notes, companions and coordinates on the server. */
export const toStoryPage = (story: Story): StoryPage => ({
  ...story,
  past: story.past.map(toPageItem),
  upcoming: story.upcoming.map(toPageItem),
});
