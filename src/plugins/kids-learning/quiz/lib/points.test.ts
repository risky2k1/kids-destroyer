import { describe, expect, it } from 'vitest';
import { itemsWithPoints } from './points';

describe('itemsWithPoints', () => {
  it('derives points from each question difficulty and preserves submitted order', () => {
    const rows = [
      { id: 'q-hard', difficulty: 'hard' },
      { id: 'q-easy', difficulty: 'easy' },
      { id: 'q-medium', difficulty: 'medium' },
    ];
    expect(itemsWithPoints(rows, ['q-easy', 'q-hard', 'q-medium'])).toEqual([
      { questionId: 'q-easy', points: 1 },
      { questionId: 'q-hard', points: 3 },
      { questionId: 'q-medium', points: 2 },
    ]);
  });

  it('updates points when a question difficulty changes on re-save', () => {
    const rows = [
      { id: 'q-1', difficulty: 'hard' },
      { id: 'q-2', difficulty: 'easy' },
    ];
    expect(itemsWithPoints(rows, ['q-1', 'q-2'])).toEqual([
      { questionId: 'q-1', points: 3 },
      { questionId: 'q-2', points: 1 },
    ]);
  });

  it('falls back to medium (2 points) for unknown difficulty and skips missing rows', () => {
    const rows = [{ id: 'q-1', difficulty: 'unknown' }];
    expect(itemsWithPoints(rows, ['q-missing', 'q-1'])).toEqual([{ questionId: 'q-1', points: 2 }]);
  });
});
