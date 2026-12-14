import { describe, expect, it } from 'vitest';
import type { Trip } from '@/plugins/trips/shared';
import { initialMoments, serializeMoments } from './moments';

describe('initialMoments', () => {
  it('copies at, label, and placeId and drops placeName', () => {
    const trip = {
      moments: [
        { at: '09:00', label: 'Ăn', placeId: 'p1', placeName: 'Phở' },
        { at: '10:00', label: 'Đi', placeId: null, placeName: null },
      ],
    } as Trip;
    expect(initialMoments(trip)).toEqual([
      { at: '09:00', label: 'Ăn', placeId: 'p1' },
      { at: '10:00', label: 'Đi', placeId: null },
    ]);
  });

  it('returns an empty list when the trip is null', () => {
    expect(initialMoments(null)).toEqual([]);
  });
});

describe('serializeMoments', () => {
  it('serializes the moment list as JSON', () => {
    expect(serializeMoments([{ at: '09:00', label: 'Ăn', placeId: null }])).toBe(
      JSON.stringify([{ at: '09:00', label: 'Ăn', placeId: null }]),
    );
  });
});
