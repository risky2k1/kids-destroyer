import { pickShape } from './doodle';
import { autoLead } from './lead';
import type { StoryItem, StoryTrip } from './types';

export type Story = {
  past: StoryItem[];
  upcoming: StoryItem[];
  startedOn: string | null;
  todayDay: number | null;
};

/** Whole days from `a` to `b`, both YYYY-MM-DD. */
export const daysBetween = (a: string, b: string): number =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000); // date-only strings parse as UTC

/** Today in Vietnam, YYYY-MM-DD. */
export const vnToday = (now = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now);

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const byDate = (a: StoryTrip, b: StoryTrip) =>
  cmp(a.startDate ?? '9999', b.startDate ?? '9999') || cmp(a.createdAt, b.createdAt);

export function buildStory(trips: StoryTrip[], startedOn: string | null, today: string): Story {
  const sorted = [...trips].sort(byDate);
  const isPast = (t: StoryTrip) =>
    t.status === 'done' && t.startDate !== null && t.startDate <= today;
  const isUpcoming = (t: StoryTrip) =>
    t.status === 'planned' || (t.startDate !== null && t.startDate > today);
  const past = sorted.filter(isPast);
  const start = startedOn ?? past[0]?.startDate ?? null;
  const dayOf = (date: string) =>
    start !== null && date >= start ? daysBetween(start, date) + 1 : null;

  return {
    past: past.map((trip, i) => ({
      trip,
      shape: pickShape(trip),
      day: dayOf(trip.startDate!),
      lead:
        trip.lead ??
        (i > 0 ? autoLead(daysBetween(past[i - 1].startDate!, trip.startDate!)) : null),
    })),
    upcoming: sorted
      .filter(isUpcoming)
      .map((trip) => ({ trip, shape: pickShape(trip), day: null, lead: trip.lead })),
    startedOn: start,
    todayDay: start === null ? null : dayOf(today),
  };
}
