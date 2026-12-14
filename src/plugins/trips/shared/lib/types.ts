export type TripStatus = 'planned' | 'done';

export type TripKind = 'trip' | 'outing';

/** `at` is always `HH:MM`. */
export interface Moment {
  at: string;
  label: string;
  placeId: string | null;
  placeName: string | null;
}

export interface Province {
  code: string;
  name: string;
  kind: string;
  mergedFrom: string | null;
  areaKm2: number | null;
  population: number | null;
  highlights: string | null;
}

export interface Spot {
  id: string;
  name: string;
  lat: number;
  lng: number;
  provinceCode: string;
  mapsUrl: string | null;
  note: string | null;
}

/** Array order = position in the trip. */
export interface TripStop {
  spot: Spot;
  activity: string | null;
}

export interface Trip {
  id: string;
  title: string;
  kind: TripKind;
  status: TripStatus;
  days: number;
  companions: string | null;
  note: string | null;
  startDate: string | null;
  createdAt: string;
  stops: TripStop[];
  moments: Moment[];
}
