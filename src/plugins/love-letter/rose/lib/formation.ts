// keep in sync with shaders/word.ts

import { basisToQuat, nlerpQuat, type Quat, type Vec3 } from '@/plugins/love-letter/shared';
import { easeInOut } from './bloom';

export { basisToQuat, nlerpQuat, type Quat };

export const FORMATION: Record<string, number> = {
  SWIRL_RAD: 3.4,
  ARC_HEIGHT: 1.8,
  FLOAT_AMP: 0.45,
  REGION_STAGGER: 0.14,
  DELAY_STAGGER: 0.28,
};

const PI = Math.PI;

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function formationDefines(): string {
  return Object.entries(FORMATION)
    .map(([key, value]) => {
      const formatted = Number.isInteger(value) ? `${value}.0` : `${value}`;
      return `#define FORM_${key} ${formatted}`;
    })
    .join('\n')
    .concat('\n');
}

export function particleForm(globalForm: number, regionCode: number, delay: number): number {
  // Stem (1) and leaf/sepal (2) start arriving slightly ahead of petals (0).
  const regionOffset = regionCode < 0.5 ? FORMATION.REGION_STAGGER : 0.0;
  const offset = regionOffset + clamp(delay, 0.0, 1.0) * FORMATION.DELAY_STAGGER;
  const span = 1.0 - FORMATION.REGION_STAGGER - FORMATION.DELAY_STAGGER;
  return easeInOut((globalForm - offset) / span);
}

export function formationPosition(
  target: Vec3,
  scatter: Vec3,
  localForm: number,
  delay: number,
  time: number,
): Vec3 {
  const t = clamp(localForm, 0.0, 1.0);
  const inv = 1.0 - t;
  const phase = delay * 6.2831853;

  const driftX = Math.sin(time * 0.55 + phase) * FORMATION.FLOAT_AMP * inv;
  const driftY = Math.cos(time * 0.45 + phase * 1.3) * FORMATION.FLOAT_AMP * inv;
  const driftZ = Math.sin(time * 0.5 + phase * 0.7 + 1.1) * FORMATION.FLOAT_AMP * inv;

  const bx = mix(scatter[0] + driftX, target[0], t);
  const by = mix(scatter[1] + driftY, target[1], t);
  const bz = mix(scatter[2] + driftZ, target[2], t);

  const swirlAng = inv > 0.0 ? FORMATION.SWIRL_RAD * Math.pow(inv, 1.6) : 0.0;
  const cosA = Math.cos(swirlAng);
  const sinA = Math.sin(swirlAng);

  const rx = bx * cosA - bz * sinA;
  const rz = bx * sinA + bz * cosA;
  const arcY = Math.sin(PI * t) * FORMATION.ARC_HEIGHT * (0.4 + 0.6 * delay);

  return [rx, by + arcY, rz];
}

export function ambientPosition(
  anchor: Vec3,
  params: [number, number, number, number, number],
  time: number,
): Vec3 {
  const freqR = params[1];
  const freqY = params[2];
  const amp = params[3];
  const phase = params[4];

  const baseR = Math.hypot(anchor[0], anchor[2]);
  const baseTheta = Math.atan2(anchor[2], anchor[0]);

  const theta = baseTheta + time * (0.045 + freqR * 0.035);
  const r = baseR + Math.sin(time * freqR + phase) * amp;
  const y = anchor[1] + Math.cos(time * freqY + phase * 1.37) * (amp * 1.4);

  return [Math.cos(theta) * r, y, Math.sin(theta) * r];
}
