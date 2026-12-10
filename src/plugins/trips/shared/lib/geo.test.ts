import { describe, expect, it } from 'vitest';
import { fitViewBox, pointInRings, project, ringsToPath, type Ring } from './geo';

const P = {
  k: 1000,
  x0: (102 * Math.PI) / 180,
  y0: Math.log(Math.tan(Math.PI / 4 + (23.5 * Math.PI) / 360)),
};

describe('project', () => {
  it('projects the origin corner to 0,0 and east/south to positive', () => {
    const [ox, oy] = project(P, 23.5, 102);
    expect(ox).toBeCloseTo(0, 9);
    expect(oy).toBeCloseTo(0, 9);
    const [x, y] = project(P, 21, 105.8);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
  });
});

describe('ringsToPath', () => {
  it('closes each ring', () => {
    expect(
      ringsToPath([
        [
          [0, 0],
          [10, 0],
          [10, 10],
        ],
      ]),
    ).toBe('M0,0L10,0L10,10Z');
  });
});

describe('pointInRings', () => {
  it('detects inside, outside, and inside a second part', () => {
    const sq: Ring = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];
    const far: Ring = [
      [100, 100],
      [110, 100],
      [110, 110],
      [100, 110],
    ];
    expect(pointInRings([5, 5], [sq])).toBe(true);
    expect(pointInRings([50, 50], [sq, far])).toBe(false);
    expect(pointInRings([105, 105], [sq, far])).toBe(true);
  });
});

describe('fitViewBox', () => {
  it('enforces minSpan for a single point', () => {
    expect(fitViewBox([[50, 50]], 10, 100)).toBe('0 0 100 100');
  });

  it('pads a spread of points', () => {
    expect(
      fitViewBox(
        [
          [0, 0],
          [200, 100],
        ],
        10,
        50,
      ),
    ).toBe('-10 -10 220 120');
  });
});
