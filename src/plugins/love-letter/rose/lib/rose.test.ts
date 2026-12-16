import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/plugins/love-letter/shared';
import {
  LAYER_COUNTS,
  LEAVES,
  PETALS,
  SHAPE,
  STEM_LENGTH,
  leafPoint,
  petalPoint,
  shapeDefines,
  stemPoint,
  type Vec3,
} from './rose';

function length3(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

describe('rose surfaces', () => {
  it('builds 29 petals in 5 layers', () => {
    expect(LAYER_COUNTS).toEqual([3, 5, 5, 8, 8]);
    expect(PETALS).toHaveLength(29);
    expect(new Set(PETALS.map((p) => p.layer)).size).toBe(5);
  });

  it('bud is a narrow upright shape', () => {
    for (const petal of PETALS) {
      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        for (const v of [-1, -0.5, 0, 0.5, 1]) {
          const { position } = petalPoint(petal, u, v, 0);
          const radial = Math.hypot(position[0], position[2]);
          expect(radial).toBeLessThanOrEqual(1.2);
          expect(position[1]).toBeGreaterThanOrEqual(-1e-6);
        }
      }
    }
  });

  it('bloom is much wider than the bud', () => {
    let maxBudRadius = 0;
    let maxBloomRadius = 0;
    for (const petal of PETALS) {
      for (const u of [0.25, 0.5, 0.75, 1]) {
        for (const v of [-1, 0, 1]) {
          const bud = petalPoint(petal, u, v, 0).position;
          const bloom = petalPoint(petal, u, v, 1).position;
          maxBudRadius = Math.max(maxBudRadius, Math.hypot(bud[0], bud[2]));
          maxBloomRadius = Math.max(maxBloomRadius, Math.hypot(bloom[0], bloom[2]));
        }
      }
    }
    expect(maxBloomRadius).toBeGreaterThanOrEqual(2.5 * maxBudRadius);
  });

  it('bloom is not a scale: petal arc length along u is preserved', () => {
    const steps = 40;
    for (const petal of PETALS) {
      let budArc = 0;
      let bloomArc = 0;
      let prevBud = petalPoint(petal, 0, 0, 0).position;
      let prevBloom = petalPoint(petal, 0, 0, 1).position;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps;
        const currBud = petalPoint(petal, u, 0, 0).position;
        const currBloom = petalPoint(petal, u, 0, 1).position;
        budArc += dist3(prevBud, currBud);
        bloomArc += dist3(prevBloom, currBloom);
        prevBud = currBud;
        prevBloom = currBloom;
      }
      const ratio = bloomArc / budArc;
      expect(ratio).toBeGreaterThanOrEqual(0.85);
      expect(ratio).toBeLessThanOrEqual(1.15);
    }
  });

  it('tangent and normal are unit and perpendicular', () => {
    for (const open of [0, 0.5, 1]) {
      for (const petal of [PETALS[0], PETALS[10], PETALS[PETALS.length - 1]]) {
        for (const u of [0.1, 0.5, 0.9]) {
          for (const v of [-0.6, 0, 0.6]) {
            const { tangent, normal } = petalPoint(petal, u, v, open);
            expect(length3(tangent)).toBeCloseTo(1, 3);
            expect(length3(normal)).toBeCloseTo(1, 3);
            expect(Math.abs(dot3(tangent, normal))).toBeCloseTo(0, 3);
          }
        }
      }
      for (const leaf of LEAVES) {
        for (const u of [0.1, 0.5, 0.9]) {
          for (const v of [-0.5, 0, 0.5]) {
            const { tangent, normal } = leafPoint(leaf, u, v, open);
            expect(length3(tangent)).toBeCloseTo(1, 3);
            expect(length3(normal)).toBeCloseTo(1, 3);
            expect(Math.abs(dot3(tangent, normal))).toBeCloseTo(0, 3);
          }
        }
      }
    }
    for (const t of [0.1, 0.5, 0.9]) {
      for (const theta of [0, 1.5, 3.14, 5]) {
        const { tangent, normal } = stemPoint(t, theta);
        expect(length3(tangent)).toBeCloseTo(1, 3);
        expect(length3(normal)).toBeCloseTo(1, 3);
        expect(Math.abs(dot3(tangent, normal))).toBeCloseTo(0, 3);
      }
    }
  });

  it('stem runs from the base down to -STEM_LENGTH', () => {
    expect(stemPoint(0, 0).position[1]).toBeCloseTo(0, 2);
    expect(Math.abs(stemPoint(1, 0).position[1] - -STEM_LENGTH)).toBeLessThanOrEqual(0.3);
  });

  it('sepals fold down when open', () => {
    const sepals = LEAVES.filter((l) => l.kind === 'sepal');
    expect(sepals).toHaveLength(5);
    for (const sepal of sepals) {
      const tipBud = leafPoint(sepal, 1, 0, 0).position;
      const tipBloom = leafPoint(sepal, 1, 0, 1).position;
      expect(tipBloom[1]).toBeLessThan(tipBud[1]);
    }
  });

  it('mulberry32 is deterministic', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 5; i++) {
      const va = a();
      const vb = b();
      expect(va).toBe(vb);
      expect(va).toBeGreaterThanOrEqual(0);
      expect(va).toBeLessThan(1);
    }
  });

  it('shapeDefines emits one float define per SHAPE key', () => {
    const defines = shapeDefines().trim().split('\n');
    expect(defines).toHaveLength(Object.keys(SHAPE).length);
    for (const line of defines) {
      expect(line).toMatch(/^#define SHAPE_[A-Z0-9_]+ -?\d+\.\d+$/);
    }
  });
});
