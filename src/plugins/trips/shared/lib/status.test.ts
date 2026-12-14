import { describe, expect, it } from 'vitest';
import {
  isMapTrip,
  provinceStatuses,
  sortTrips,
  spotsInProvince,
  tripProvinceCodes,
} from './status';
import type { Trip, TripStatus } from './types';

const spot = (name: string, provinceCode: string) => ({
  id: name,
  name,
  lat: 0,
  lng: 0,
  provinceCode,
  mapsUrl: null,
  note: null,
});
const trip = (
  id: string,
  status: TripStatus,
  stops: [string, string][],
  startDate: string | null = null,
  createdAt = '2026-01-01',
): Trip => ({
  id,
  title: id,
  status,
  days: 1,
  companions: null,
  note: null,
  kind: 'trip',
  startDate,
  createdAt,
  stops: stops.map(([n, c]) => ({ spot: spot(n, c), activity: null })),
  moments: [],
});

describe('status', () => {
  it('lists distinct province codes in stop order', () => {
    expect(
      tripProvinceCodes(
        trip('a', 'done', [
          ['x', '02'],
          ['y', '01'],
          ['z', '02'],
        ]),
      ),
    ).toEqual(['02', '01']);
  });
  it('done wins over planned; empty trips contribute nothing', () => {
    const s = provinceStatuses([
      trip('a', 'planned', [
        ['x', '01'],
        ['y', '02'],
      ]),
      trip('b', 'done', [['z', '01']]),
      trip('c', 'done', []),
    ]);
    expect(s).toEqual({ '01': 'done', '02': 'planned' });
  });
  it('sorts done by startDate desc (nulls last) then planned by createdAt desc', () => {
    const out = sortTrips([
      trip('p-old', 'planned', [], null, '2026-01-01'),
      trip('d-null', 'done', [], null),
      trip('p-new', 'planned', [], null, '2026-02-01'),
      trip('d-old', 'done', [], '2025-01-01'),
      trip('d-new', 'done', [], '2026-01-01'),
    ]);
    expect(out.map((t) => t.id)).toEqual(['d-new', 'd-old', 'd-null', 'p-new', 'p-old']);
  });
  it('isMapTrip is true only for kind trip', () => {
    const base = trip('a', 'done', []);
    expect(isMapTrip(base)).toBe(true);
    expect(isMapTrip({ ...base, kind: 'outing' })).toBe(false);
  });
  it('lists distinct spot names in a province', () => {
    const ts = [
      trip('a', 'done', [
        ['x', '01'],
        ['y', '02'],
      ]),
      trip('b', 'planned', [['x', '01']]),
    ];
    expect(spotsInProvince(ts, '01')).toEqual(['x']);
  });
});
