import { describe, expect, it } from 'vitest';
import { treeRows } from './shapes';

describe('treeRows', () => {
  it('fills every row and widens within each tier', () => {
    const rows = treeRows(['Te amo', 'I love you', "Je t'aime"]);
    expect(rows).toHaveLength(27);
    expect(rows.every((row) => row.text.length > 0)).toBe(true);
    for (const [start, end] of [
      [0, 8],
      [8, 17],
      [17, 27],
    ]) {
      const widths = rows.slice(start, end).map((row) => row.width);
      expect(widths).toEqual([...widths].sort((a, b) => a - b));
    }
  });

  it('repeats a single phrase', () => {
    expect(treeRows(['Te amo'])).toHaveLength(27);
  });
});
