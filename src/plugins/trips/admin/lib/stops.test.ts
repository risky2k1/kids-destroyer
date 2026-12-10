import { describe, expect, it } from 'vitest';
import { addStop, moveStop, removeStop } from './stops';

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
