// keep in sync with shaders/word.ts

import { easeInOut } from './bloom';
import type { Vec3 } from './rose';

export type Quat = [number, number, number, number];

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

export function basisToQuat(xAxis: Vec3, yAxis: Vec3, zAxis: Vec3): Quat {
  // Columns are xAxis, yAxis, zAxis => m[row][col]
  const m00 = xAxis[0];
  const m10 = xAxis[1];
  const m20 = xAxis[2];
  const m01 = yAxis[0];
  const m11 = yAxis[1];
  const m21 = yAxis[2];
  const m02 = zAxis[0];
  const m12 = zAxis[1];
  const m22 = zAxis[2];

  const trace = m00 + m11 + m22;
  let qx: number;
  let qy: number;
  let qz: number;
  let qw: number;

  if (trace > 0.0) {
    const s = Math.sqrt(trace + 1.0) * 2.0;
    qw = 0.25 * s;
    qx = (m21 - m12) / s;
    qy = (m02 - m20) / s;
    qz = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1.0 + m00 - m11 - m22) * 2.0;
    qw = (m21 - m12) / s;
    qx = 0.25 * s;
    qy = (m01 + m10) / s;
    qz = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1.0 + m11 - m00 - m22) * 2.0;
    qw = (m02 - m20) / s;
    qx = (m01 + m10) / s;
    qy = 0.25 * s;
    qz = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1.0 + m22 - m00 - m11) * 2.0;
    qw = (m10 - m01) / s;
    qx = (m02 + m20) / s;
    qy = (m12 + m21) / s;
    qz = 0.25 * s;
  }

  const len = Math.hypot(qx, qy, qz, qw);
  return [qx / len, qy / len, qz / len, qw / len];
}

export function nlerpQuat(a: Quat, b: Quat, t: number): Quat {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = dot < 0.0 ? -1.0 : 1.0;
  const x = mix(a[0], b[0] * sign, t);
  const y = mix(a[1], b[1] * sign, t);
  const z = mix(a[2], b[2] * sign, t);
  const w = mix(a[3], b[3] * sign, t);
  const len = Math.hypot(x, y, z, w);
  return [x / len, y / len, z / len, w / len];
}
