import { describe, expect, it } from 'vitest';
import {
  FORMATION,
  ambientPosition,
  basisToQuat,
  formationDefines,
  formationPosition,
  nlerpQuat,
  particleForm,
  type Quat,
} from './formation';
import type { Vec3 } from './rose';

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function quatLen(q: Quat): number {
  return Math.hypot(q[0], q[1], q[2], q[3]);
}

function isFiniteQuat(q: Quat): boolean {
  return q.every((v) => Number.isFinite(v));
}

describe('formation and ambient math', () => {
  it('formationDefines emits one float define per FORMATION key', () => {
    const lines = formationDefines().trim().split('\n');
    expect(lines).toHaveLength(Object.keys(FORMATION).length);
    for (const line of lines) {
      expect(line).toMatch(/^#define FORM_[A-Z0-9_]+ -?\d+\.\d+$/);
    }
  });

  it('particleForm hits exact 0 and 1 at ends and is monotonic', () => {
    for (const regionCode of [0, 1, 2]) {
      for (const delay of [0, 0.5, 1]) {
        expect(particleForm(0, regionCode, delay)).toBe(0);
        expect(particleForm(1, regionCode, delay)).toBe(1);

        let prev = 0;
        for (let i = 1; i <= 20; i++) {
          const curr = particleForm(i / 20, regionCode, delay);
          expect(curr).toBeGreaterThanOrEqual(prev);
          prev = curr;
        }
      }
    }
  });

  it('stem and leaf arrive no later than petals', () => {
    expect(particleForm(0.45, 1, 0.3)).toBeGreaterThanOrEqual(particleForm(0.45, 0, 0.3));
    expect(particleForm(0.45, 2, 0.3)).toBeGreaterThanOrEqual(particleForm(0.45, 0, 0.3));
  });

  it('formationPosition matches target exactly at t=1 for any time', () => {
    const target: Vec3 = [1.2, 2.3, -0.8];
    const scatter: Vec3 = [9.5, -3.2, 4.1];
    for (const time of [0, 2.5, 10]) {
      const pos = formationPosition(target, scatter, 1, 0.4, time);
      expect(dist3(pos, target)).toBeLessThan(1e-6);
    }
  });

  it('formationPosition stays within drift bounds of scatter radius and y at t=0 for any time', () => {
    const target: Vec3 = [0.6, 1.4, -0.3];
    const scatter: Vec3 = [8.4, -2.5, 5.2];
    const scatterR = Math.hypot(scatter[0], scatter[2]);
    const maxRadialDrift = Math.SQRT2 * FORMATION.FLOAT_AMP;

    for (const time of [0, 1.1, 3.7, 9.4, 25]) {
      const pos = formationPosition(target, scatter, 0, 0.65, time);
      const posR = Math.hypot(pos[0], pos[2]);
      expect(Math.abs(pos[1] - scatter[1])).toBeLessThanOrEqual(FORMATION.FLOAT_AMP + 1e-6);
      expect(Math.abs(posR - scatterR)).toBeLessThanOrEqual(maxRadialDrift + 1e-6);
    }
  });

  it('formationPosition drifts visibly at t=0 as time advances', () => {
    const target: Vec3 = [0.5, 1.2, 0.4];
    const scatter: Vec3 = [10, 1, -4];
    const p0 = formationPosition(target, scatter, 0, 0.3, 0);
    const p2 = formationPosition(target, scatter, 0, 0.3, 2);
    expect(dist3(p0, p2)).toBeGreaterThan(0.05);
  });

  it('formationPosition curves off the straight chord at t=0.5', () => {
    const target: Vec3 = [0.5, 1.2, 0.4];
    const scatter: Vec3 = [10, 0, 0];
    const start = formationPosition(target, scatter, 0, 0.5, 0);
    const mid = formationPosition(target, scatter, 0.5, 0.5, 0);
    const chordMid: Vec3 = [
      (start[0] + target[0]) * 0.5,
      (start[1] + target[1]) * 0.5,
      (start[2] + target[2]) * 0.5,
    ];
    expect(dist3(mid, chordMid)).toBeGreaterThan(0.3);
  });

  it('ambientPosition stays outside the rose core across time', () => {
    const anchor: Vec3 = [5.0, 0.5, 0.0];
    const params: [number, number, number, number, number] = [0, 0.3, 0.25, 0.5, 1.2];
    for (let i = 0; i < 20; i++) {
      const time = i * 1.5;
      const pos = ambientPosition(anchor, params, time);
      expect(Math.hypot(pos[0], pos[2])).toBeGreaterThanOrEqual(4.2);
    }
  });

  it('basisToQuat and nlerpQuat stay unit and NaN-free for identical and 180-deg rotated bases', () => {
    const qId = basisToQuat([1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const qRotX = basisToQuat([1, 0, 0], [0, -1, 0], [0, 0, -1]);
    const qRotY = basisToQuat([-1, 0, 0], [0, 1, 0], [0, 0, -1]);
    const qRotZ = basisToQuat([-1, 0, 0], [0, -1, 0], [0, 0, 1]);

    for (const q of [qId, qRotX, qRotY, qRotZ]) {
      expect(isFiniteQuat(q)).toBe(true);
      expect(quatLen(q)).toBeCloseTo(1, 5);
    }

    const negId: Quat = [-qId[0], -qId[1], -qId[2], -qId[3]];
    for (const [a, b] of [
      [qId, qId],
      [qId, negId],
      [qId, qRotX],
      [qRotY, qRotZ],
    ] as const) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const interp = nlerpQuat(a, b, t);
        expect(isFiniteQuat(interp)).toBe(true);
        expect(quatLen(interp)).toBeCloseTo(1, 5);
      }
    }
  });
});
