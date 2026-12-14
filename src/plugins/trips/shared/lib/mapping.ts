import type { Province, Spot, Trip, TripKind, TripStatus } from './types';

export type ProvinceRow = {
  code: string;
  name: string;
  kind: string;
  merged_from: string | null;
  area_km2: number | string | null;
  population: number | null;
  highlights: string | null;
};

export type SpotRow = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  province_code: string;
  maps_url: string | null;
  note: string | null;
};

export type TripRow = {
  id: string;
  title: string;
  status: string;
  kind: string;
  days: number;
  companions: string | null;
  note: string | null;
  start_date: string | null;
  created_at: string;
  trp_trip_stops: { position: number; activity: string | null; trp_spots: SpotRow }[];
  trp_moments: {
    position: number;
    at: string;
    label: string;
    place_id: string | null;
    plc_places: { name: string } | null;
  }[];
};

export const SPOT_COLUMNS = 'id, name, lat, lng, province_code, maps_url, note';
export const TRIP_SELECT =
  'id, title, status, kind, days, companions, note, start_date, created_at, trp_trip_stops(position, activity, trp_spots(*)), trp_moments(position, at, label, place_id, plc_places(name))';

export const toProvince = (r: ProvinceRow): Province => ({
  code: r.code,
  name: r.name,
  kind: r.kind,
  mergedFrom: r.merged_from,
  areaKm2: r.area_km2 === null ? null : Number(r.area_km2), // PostgREST may send numeric as string
  population: r.population,
  highlights: r.highlights,
});

export const toSpot = (r: SpotRow): Spot => ({
  id: r.id,
  name: r.name,
  lat: r.lat,
  lng: r.lng,
  provinceCode: r.province_code,
  mapsUrl: r.maps_url,
  note: r.note,
});

export const toTrip = (r: TripRow): Trip => ({
  id: r.id,
  title: r.title,
  kind: r.kind as TripKind,
  status: r.status as TripStatus,
  days: r.days,
  companions: r.companions,
  note: r.note,
  startDate: r.start_date,
  createdAt: r.created_at,
  stops: [...r.trp_trip_stops]
    .sort((a, b) => a.position - b.position)
    .map((s) => ({ spot: toSpot(s.trp_spots), activity: s.activity })),
  moments: [...r.trp_moments]
    .sort((a, b) => a.position - b.position)
    .map((m) => ({
      at: m.at.slice(0, 5),
      label: m.label,
      placeId: m.place_id,
      placeName: m.plc_places === null ? null : m.plc_places.name,
    })),
});
