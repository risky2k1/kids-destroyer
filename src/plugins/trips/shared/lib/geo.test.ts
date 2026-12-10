import { describe, expect, it } from 'vitest';
import map from './vn-map.json';
import { fitViewBox, pointInRings, project, ringsToPath, unproject, type Ring } from './geo';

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

describe('vn-map.json', () => {
  const provinces = map.provinces as { code: string; name: string; rings: Ring[] }[];
  const contains = (name: string, lat: number, lng: number) =>
    pointInRings(project(map.projection, lat, lng), provinces.find((p) => p.name === name)!.rings);

  it('has 34 provinces with unique codes', () => {
    expect(provinces).toHaveLength(34);
    expect(new Set(provinces.map((p) => p.code)).size).toBe(34);
  });

  it('puts Hà Nội inside the Hà Nội province', () => {
    expect(contains('Hà Nội', 21.0285, 105.8542)).toBe(true);
  });

  it('puts Sì Thâu Chải inside Lai Châu', () => {
    expect(contains('Lai Châu', 22.39, 103.25)).toBe(true);
  });

  it('keeps Côn Đảo inside TP. Hồ Chí Minh and Cồn Cỏ inside Quảng Trị', () => {
    // Côn Sơn island inland; 8.68,106.61 is in Côn Sơn bay, outside the coastline even in the source.
    expect(contains('TP. Hồ Chí Minh', 8.7, 106.6)).toBe(true);
    expect(contains('Quảng Trị', 17.16, 107.34)).toBe(true);
  });

  it('keeps the archipelagos inside Đà Nẵng and Khánh Hòa', () => {
    const near = (name: string, lat: number, lng: number) => {
      const [x, y] = project(map.projection, lat, lng);
      return provinces
        .find((p) => p.name === name)!
        .rings.some((r) => r.some(([vx, vy]) => Math.hypot(vx - x, vy - y) < 5));
    };
    expect(near('Đà Nẵng', 16.5, 111.6)).toBe(true);
    expect(near('Khánh Hòa', 7.5682, 111.5711)).toBe(true);
  });
});

describe('unproject', () => {
  it('inverts project', () => {
    const [x, y] = project(P, 21, 105.8);
    const [lat, lng] = unproject(P, x, y);
    expect(lat).toBeCloseTo(21, 6);
    expect(lng).toBeCloseTo(105.8, 6);
  });
});
