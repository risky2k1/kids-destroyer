import 'server-only';
import { z } from 'zod';

import { createClient } from '@/core/supabase/server';
import { isMapTrip, sortTrips } from './lib/status';
import {
  SPOT_COLUMNS,
  TRIP_SELECT,
  toProvince,
  toSpot,
  toTrip,
  type ProvinceRow,
  type SpotRow,
  type TripRow,
} from './lib/mapping';
import type { Province, Spot, Trip } from './lib/types';

export async function listProvinces(): Promise<Province[]> {
  const sb = await createClient();
  const { data, error } = await sb
    .from('trp_provinces')
    .select('code, name, kind, merged_from, area_km2, population, highlights')
    .order('name');
  if (error) throw new Error(error.message);
  return (data as ProvinceRow[]).map(toProvince);
}

export async function listSpots(): Promise<Spot[]> {
  const sb = await createClient();
  const { data, error } = await sb.from('trp_spots').select(SPOT_COLUMNS).order('name');
  if (error) throw new Error(error.message);
  return (data as SpotRow[]).map(toSpot);
}

export async function listPlaceOptions(): Promise<{ id: string; name: string }[]> {
  const sb = await createClient();
  const { data, error } = await sb
    .from('plc_places')
    .select('id, name')
    .eq('review_status', 'approved')
    .order('name');
  if (error) throw new Error(error.message);
  return data;
}

export async function listTrips(): Promise<Trip[]> {
  const sb = await createClient();
  const { data, error } = await sb.from('trp_trips').select(TRIP_SELECT);
  if (error) throw new Error(error.message);
  return sortTrips((data as unknown as TripRow[]).map(toTrip));
}

export async function listMapTrips(): Promise<Trip[]> {
  const sb = await createClient();
  const { data, error } = await sb.from('trp_trips').select(TRIP_SELECT).eq('kind', 'trip');
  if (error) throw new Error(error.message);
  return sortTrips((data as unknown as TripRow[]).map(toTrip)).filter(isMapTrip);
}

export async function getTrip(id: string): Promise<Trip | null> {
  // A malformed id would make Postgres throw (22P02); treat it as "not found".
  if (!z.uuid().safeParse(id).success) return null;
  const sb = await createClient();
  const { data, error } = await sb.from('trp_trips').select(TRIP_SELECT).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toTrip(data as unknown as TripRow) : null;
}

// Row mapping for modules of this plugin that select trips through another table.
export { TRIP_SELECT, toTrip, type TripRow } from './lib/mapping';
// The raw map, for server code that must not pull the map component into its page.
export { VN_MAP } from './lib/vnMap';
