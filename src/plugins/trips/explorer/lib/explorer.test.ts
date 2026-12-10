import { describe, expect, it } from 'vitest';
import type { Trip, TripStatus } from '@/plugins/trips/shared';
import { emptyPresetText, formatViDate, plannedForPreset, tripsInProvince } from './explorer';

const trip = (id: string, status: TripStatus, days: number, codes: string[]): Trip => ({
  id,
  title: id,
  status,
  days,
  companions: null,
  note: null,
  startDate: null,
  createdAt: '2026-01-01',
  stops: codes.map((c) => ({
    spot: { id: c, name: c, lat: 0, lng: 0, provinceCode: c, mapsUrl: null, note: null },
    activity: null,
  })),
});

describe('explorer lib', () => {
  const trips = [
    trip('a', 'done', 3, ['01', '02']),
    trip('b', 'planned', 3, ['03']),
    trip('c', 'planned', 1, ['01']),
  ];

  it('tripsInProvince picks trips touching the province', () => {
    expect(tripsInProvince(trips, '01').map((t) => t.id)).toEqual(['a', 'c']);
    expect(tripsInProvince(trips, '99')).toEqual([]);
  });

  it('plannedForPreset keeps only planned trips matching the preset', () => {
    expect(plannedForPreset(trips, '3').map((t) => t.id)).toEqual(['b']);
    expect(plannedForPreset(trips, '2')).toEqual([]);
    expect(plannedForPreset(trips, 'nope')).toEqual([]);
  });

  it('formatViDate turns YYYY-MM-DD into dd/mm/yyyy without Date', () => {
    expect(formatViDate('2026-03-07')).toBe('07/03/2026');
  });
});

describe('emptyPresetText', () => {
  it('reads naturally for every preset', () => {
    expect(['1', '2', '3', '4', '5+'].map(emptyPresetText)).toEqual([
      'Chưa có chuyến dự định nào trong ngày',
      'Chưa có chuyến dự định nào 2N1Đ',
      'Chưa có chuyến dự định nào 3N2Đ',
      'Chưa có chuyến dự định nào 4N3Đ',
      'Chưa có chuyến dự định nào dài hơn 4 ngày',
    ]);
  });
});
