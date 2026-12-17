import { describe, expect, it } from 'vitest';
import { curve } from './wanderer';

describe('curve', () => {
  const sq: [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  it('passes through every control point and closes on its start', () => {
    const pts = curve(sq, 4, true);
    for (const c of sq) expect(pts.some((p) => p[0] === c[0] && p[1] === c[1])).toBe(true);
    expect(pts.at(-1)).toEqual(pts[0]);
    expect(pts).toHaveLength(4 * 4 + 1);
  });
  it('an open curve ends on its last control point', () => {
    expect(curve(sq, 3, false).at(-1)).toEqual([0, 1]);
  });
});
