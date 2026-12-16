import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/plugins/love-letter/shared';
import {
  TIERS,
  TREE_GEOM,
  cloudSample,
  foliageSample,
  ornamentSample,
  starCoreSample,
  starEdgeRadius,
  starRaySample,
  trunkSample,
} from './tree';

function len3(v: readonly [number, number, number]): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function dot3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

describe('xmas-tree 3D geometry', () => {
  it('tapers trunk from bottom to top with orthonormal tangent and normal', () => {
    const bot = trunkSample(0, 0.5);
    const top = trunkSample(1, 0.5);
    expect(bot.target[1]).toBeCloseTo(TREE_GEOM.TRUNK_BOTTOM_Y, 4);
    expect(top.target[1]).toBeCloseTo(TREE_GEOM.TRUNK_TOP_Y, 4);

    const rBot = Math.hypot(bot.target[0], bot.target[2]);
    const rTop = Math.hypot(top.target[0], top.target[2]);
    expect(rBot).toBeGreaterThan(rTop * 2);

    for (const h of [0.1, 0.5, 0.9]) {
      for (const theta of [0, 1.4, 3.8]) {
        const s = trunkSample(h, theta);
        expect(len3(s.basisX)).toBeCloseTo(1, 4);
        expect(len3(s.basisZ)).toBeCloseTo(1, 4);
        expect(Math.abs(dot3(s.basisX, s.basisZ))).toBeCloseTo(0, 4);
      }
    }
  });

  it('defines 6 tiers with monotonically increasing height and decreasing base radius', () => {
    expect(TIERS).toHaveLength(6);
    for (let i = 1; i < TIERS.length; i++) {
      expect(TIERS[i].baseY).toBeGreaterThan(TIERS[i - 1].baseY);
      expect(TIERS[i].topY).toBeGreaterThan(TIERS[i - 1].topY);
      expect(TIERS[i].baseR).toBeLessThan(TIERS[i - 1].baseR);
    }

    const rand = mulberry32(11);
    for (let k = 0; k < TIERS.length; k++) {
      const s = foliageSample(k, rand);
      expect(len3(s.basisX)).toBeCloseTo(1, 4);
      expect(len3(s.basisZ)).toBeCloseTo(1, 4);
      expect(Math.abs(dot3(s.basisX, s.basisZ))).toBeCloseTo(0, 4);
      expect(s.meta[0]).toBe(k);
    }
  });

  it('places cloud samples inside [CLOUD_MIN_Y, CLOUD_MAX_Y] and ornaments above tier bases', () => {
    const rand = mulberry32(22);
    for (let i = 0; i < 80; i++) {
      const c = cloudSample(rand);
      expect(c.target[1]).toBeGreaterThanOrEqual(TREE_GEOM.CLOUD_MIN_Y - 1e-5);
      expect(c.target[1]).toBeLessThanOrEqual(TREE_GEOM.CLOUD_MAX_Y + 1e-5);
    }

    const o = ornamentSample(2, 0.5, rand);
    expect(o.origin[1]).toBeGreaterThanOrEqual(TREE_GEOM.CLOUD_MIN_Y - 0.3);
    expect(o.target[1]).toBeLessThan(TIERS[2].topY + 0.3);
    expect(len3(o.basisX)).toBeCloseTo(1, 4);
    expect(len3(o.basisZ)).toBeCloseTo(1, 4);
  });

  it('builds a 3D 5-pointed star with 5 outer tips, Z thickness, inner clearance >= 0.23 and positive radialSpan', () => {
    expect(starEdgeRadius(0)).toBeCloseTo(TREE_GEOM.STAR_R_OUT, 4);
    expect(starEdgeRadius(Math.PI / 5)).toBeCloseTo(TREE_GEOM.STAR_R_IN, 4);

    const core = starCoreSample();
    expect(core.target).toEqual([0, TREE_GEOM.STAR_CENTER_Y, 0]);
    expect(core.origin[1]).toBeGreaterThan(TREE_GEOM.CLOUD_MIN_Y);

    const rand = mulberry32(33);
    let maxAbsZ = 0;
    let maxR = 0;
    const raysSeen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const s = starRaySample(i, rand);
      const dx = s.target[0];
      const dy = s.target[1] - TREE_GEOM.STAR_CENTER_Y;
      const r2d = Math.hypot(dx, dy);
      expect(r2d).toBeGreaterThanOrEqual(TREE_GEOM.STAR_CLEAR_R - 1e-5);
      expect(s.meta[1]).toBeGreaterThan(0.05); // positive radialSpan to perimeter
      expect(len3(s.basisX)).toBeCloseTo(1, 4);
      expect(len3(s.basisZ)).toBeCloseTo(1, 4);
      expect(Math.abs(dot3(s.basisX, s.basisZ))).toBeCloseTo(0, 4);
      maxAbsZ = Math.max(maxAbsZ, Math.abs(s.target[2]));
      maxR = Math.max(maxR, r2d);
      raysSeen.add(s.meta[0]);
    }
    expect(raysSeen.size).toBe(5);
    expect(maxAbsZ).toBeGreaterThan(0.15);
    expect(maxR).toBeGreaterThan(0.8);
  });
});
