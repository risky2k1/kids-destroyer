import { describe, expect, it } from 'vitest';
import { tripFormValues, tripInput, type Trip } from '@/plugins/trips/shared';
import { addStop, initialStops, moveStop, removeStop, serializeStops } from './stops';

const a = { spotId: 'a', activity: 'ăn' };
const b = { spotId: 'b', activity: '' };
const c = { spotId: 'c', activity: '' };

describe('stops', () => {
  it('moveStop is a no-op past the ends', () => {
    expect(moveStop([a, b, c], 0, -1)).toEqual([a, b, c]);
    expect(moveStop([a, b, c], 2, 1)).toEqual([a, b, c]);
  });
  it('moveStop swaps with the neighbour', () => {
    expect(moveStop([a, b, c], 0, 1)).toEqual([b, a, c]);
    expect(moveStop([a, b, c], 2, -1)).toEqual([a, c, b]);
  });
  it('removeStop drops one row', () => {
    expect(removeStop([a, b], 1)).toEqual([a]);
  });
  it('addStop appends, duplicates allowed', () => {
    expect(addStop([a], a.spotId)).toEqual([a, { spotId: 'a', activity: '' }]);
  });
});

describe('initialStops + serializeStops', () => {
  const id = (n: number) => `123e4567-e89b-42d3-a456-42661417400${n}`;
  const spot = (n: number) => ({
    id: id(n),
    name: 's',
    lat: 0,
    lng: 0,
    provinceCode: '01',
    mapsUrl: null,
    note: null,
  });
  const trip = {
    stops: [
      { spot: spot(1), activity: 'ăn' },
      { spot: spot(2), activity: null },
    ],
  } as Trip;

  it('is what the editor starts from and submits', () => {
    expect(initialStops(trip)).toEqual([
      { spotId: id(1), activity: 'ăn' },
      { spotId: id(2), activity: '' },
    ]);
    expect(initialStops(null)).toEqual([]);
    expect(serializeStops(initialStops(trip))).toBe(JSON.stringify(initialStops(trip)));
  });

  it('round-trips through the trip schema unchanged', () => {
    const fd = new FormData();
    fd.set('kind', 'trip');
    fd.set('title', 'T');
    fd.set('status', 'planned');
    fd.set('days', '1');
    fd.set('stops', serializeStops(initialStops(trip)));
    const parsed = tripInput.parse(tripFormValues(fd));
    if (parsed.kind !== 'trip') throw new Error('expected trip');
    expect(parsed.stops).toEqual([
      { spotId: id(1), activity: 'ăn' },
      { spotId: id(2), activity: null },
    ]);
  });
});
