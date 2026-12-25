import type { StoryTrip } from './types';

/** Test fixture: a finished outing with nothing in it. */
export const storyTrip = (over: Partial<StoryTrip> = {}): StoryTrip => ({
  id: 't1',
  title: 'Một buổi',
  kind: 'outing',
  status: 'done',
  days: 1,
  companions: null,
  note: null,
  startDate: '2026-01-01',
  createdAt: '2026-01-01T00:00:00Z',
  stops: [],
  moments: [],
  lead: null,
  doodle: null,
  momentIcons: [],
  notes: [],
  ...over,
});
