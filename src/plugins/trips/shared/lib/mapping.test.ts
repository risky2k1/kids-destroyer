import { describe, expect, it } from 'vitest';
import { toProvince, toSpot, toTrip } from './mapping';

const spotRow = {
  id: 's1',
  name: 'Hồ',
  lat: 21,
  lng: 105,
  province_code: '01',
  maps_url: null,
  note: null,
};

describe('mapping', () => {
  it('toProvince converts numeric strings and keeps nulls', () => {
    const p = toProvince({
      code: '01',
      name: 'Hà Nội',
      kind: 'city',
      merged_from: null,
      area_km2: '3359.8' as unknown as number,
      population: null,
      highlights: null,
    });
    expect(p.areaKm2).toBe(3359.8);
    expect(p.population).toBeNull();
    expect(p.mergedFrom).toBeNull();
  });

  it('toSpot maps snake_case to camelCase', () => {
    expect(toSpot(spotRow).provinceCode).toBe('01');
  });

  it('toTrip sorts stops by position', () => {
    const t = toTrip({
      id: 't',
      title: 'T',
      status: 'done',
      days: 2,
      companions: null,
      note: null,
      start_date: '2026-01-01',
      created_at: 'c',
      trp_trip_stops: [
        { position: 2, activity: 'b', trp_spots: { ...spotRow, id: 'b' } },
        { position: 1, activity: 'a', trp_spots: { ...spotRow, id: 'a' } },
      ],
    });
    expect(t.stops.map((s) => s.spot.id)).toEqual(['a', 'b']);
    expect(t.startDate).toBe('2026-01-01');
  });
});
