import { describe, expect, it } from 'vitest';
import { QUAT_GLSL, basisToQuat, nlerpQuat } from './quat';

describe('shared quaternion math', () => {
  it('basisToQuat and nlerpQuat stay unit and NaN-free for identical and 180-deg rotated bases', () => {
    const qId = basisToQuat([1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const qRotX = basisToQuat([1, 0, 0], [0, -1, 0], [0, 0, -1]);
    const qRotY = basisToQuat([-1, 0, 0], [0, 1, 0], [0, 0, -1]);
    const qRotZ = basisToQuat([-1, 0, 0], [0, -1, 0], [0, 0, 1]);

    for (const q of [qId, qRotX, qRotY, qRotZ]) {
      expect(q.every(Number.isFinite)).toBe(true);
      expect(Math.hypot(...q)).toBeCloseTo(1, 5);
    }

    for (const [a, b] of [
      [qId, qId],
      [qId, qRotX],
      [qId, qRotY],
      [qId, qRotZ],
      [qRotX, qRotY],
    ] as const) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const interp = nlerpQuat(a, b, t);
        expect(interp.every(Number.isFinite)).toBe(true);
        expect(Math.hypot(...interp)).toBeCloseTo(1, 5);
      }
    }
  });

  it('exports GLSL helpers for basisToQuat, nlerpQuat and rotateByQuat', () => {
    expect(QUAT_GLSL).toContain('vec4 basisToQuat(');
    expect(QUAT_GLSL).toContain('vec4 nlerpQuat(');
    expect(QUAT_GLSL).toContain('vec3 rotateByQuat(');
  });
});
