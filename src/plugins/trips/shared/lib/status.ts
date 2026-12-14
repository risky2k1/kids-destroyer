import type { Trip, TripStatus } from './types';

export function isMapTrip(trip: Trip): boolean {
  return trip.kind === 'trip';
}

export const tripProvinceCodes = (trip: Trip): string[] => [
  ...new Set(trip.stops.map((s) => s.spot.provinceCode)),
];

export function provinceStatuses(trips: Trip[]): Record<string, TripStatus> {
  const out: Record<string, TripStatus> = {};
  for (const t of trips)
    for (const code of tripProvinceCodes(t)) if (out[code] !== 'done') out[code] = t.status;
  return out;
}

/** Done first by startDate desc (nulls last), then planned by createdAt desc. */
export function sortTrips(trips: Trip[]): Trip[] {
  const desc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
  return [...trips].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'done' ? -1 : 1;
    if (a.status === 'planned') return desc(a.createdAt, b.createdAt);
    if (a.startDate === b.startDate) return 0;
    if (a.startDate === null) return 1;
    if (b.startDate === null) return -1;
    return desc(a.startDate, b.startDate);
  });
}

export const spotsInProvince = (trips: Trip[], code: string): string[] => [
  ...new Set(
    trips.flatMap((t) =>
      t.stops.filter((s) => s.spot.provinceCode === code).map((s) => s.spot.name),
    ),
  ),
];
