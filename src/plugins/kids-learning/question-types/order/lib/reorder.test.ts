import { describe, expect, it } from 'vitest';
import { moveTo } from './reorder';

describe('moveTo', () => {
  it('moves an element forward from index 0 to index 2', () => {
    expect(moveTo([0, 1, 2, 3], 0, 2)).toEqual([1, 2, 0, 3]);
  });

  it('moves an element backward from index 3 to index 0', () => {
    expect(moveTo([0, 1, 2, 3], 3, 0)).toEqual([3, 0, 1, 2]);
  });

  it('returns a new array copy when from === to', () => {
    const input = ['a', 'b', 'c'];
    const result = moveTo(input, 1, 1);
    expect(result).toEqual(input);
    expect(result).not.toBe(input);
  });

  it('returns an unchanged copy when from or to is out of range', () => {
    const input = [0, 1, 2, 3];
    const negFrom = moveTo(input, -1, 2);
    expect(negFrom).toEqual(input);
    expect(negFrom).not.toBe(input);

    const highTo = moveTo(input, 0, 9);
    expect(highTo).toEqual(input);
    expect(highTo).not.toBe(input);

    const negTo = moveTo(input, 1, -1);
    expect(negTo).toEqual(input);
    expect(negTo).not.toBe(input);

    const highFrom = moveTo(input, 4, 1);
    expect(highFrom).toEqual(input);
    expect(highFrom).not.toBe(input);
  });

  it('always returns a permutation of the input for any valid (from, to)', () => {
    const input = [10, 20, 30, 40, 50];
    const sorted = [...input].sort((a, b) => a - b);

    for (let from = 0; from < input.length; from++) {
      for (let to = 0; to < input.length; to++) {
        const result = moveTo(input, from, to);
        expect(result).toHaveLength(input.length);
        expect([...result].sort((a, b) => a - b)).toEqual(sorted);
        expect(result[to]).toBe(input[from]);
      }
    }
  });
});
