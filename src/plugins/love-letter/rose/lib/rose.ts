// keep in sync with shaders/word.ts

export type Vec3 = [number, number, number];

export interface SurfacePoint {
  position: Vec3;
  tangent: Vec3;
  normal: Vec3;
}

export interface PetalSpec {
  layer: number;
  azimuth: number;
  length: number;
  width: number;
}

export interface LeafSpec {
  kind: 'leaf' | 'sepal';
  attachY: number;
  azimuth: number;
  length: number;
  width: number;
}

export const LAYER_COUNTS: readonly number[] = [3, 5, 5, 8, 8];
export const STEM_LENGTH = 7;
export const STEM_RADIUS = 0.19;

export const SHAPE: Record<string, number> = {
  BUD_BASE_R_IN: 0.1,
  BUD_BASE_R_OUT: 0.42,
  BLOOM_BASE_R_IN: 0.14,
  BLOOM_BASE_R_OUT: 0.56,
  BUD_TILT_IN: 0.18,
  BUD_TILT_OUT: 0.56,
  BLOOM_TILT_IN: 0.28,
  BLOOM_TILT_OUT: 1.18,
  BUD_BEND_IN: -0.42,
  BUD_BEND_OUT: -0.96,
  BLOOM_BEND_IN: -0.14,
  BLOOM_BEND_OUT: 0.18,
  BLOOM_CURL_IN: 0.04,
  BLOOM_CURL_OUT: 0.24,
  BUD_WRAP: 0.92,
  BLOOM_WRAP: 0.34,
  BUD_CUP: 0.28,
  BLOOM_CUP: 0.22,
  RUFFLE_AMP: 0.22,
  RUFFLE_FREQ: 5.5,
  STEM_CURVE_X: 0.2,
  STEM_CURVE_Z: 0.1,
  SEPAL_BASE_R: 0.42,
  SEPAL_BUD_TILT: 0.52,
  SEPAL_BLOOM_TILT: 2.05,
  SEPAL_BUD_BEND: -0.62,
  SEPAL_BLOOM_BEND: 0.35,
  LEAF_TILT: 1.12,
  LEAF_DROOP: 0.48,
  LEAF_FOLD: 0.16,
};

const PI = Math.PI;
const GOLDEN_OFFSET = 2.399963229728653;

function buildPetals(): PetalSpec[] {
  const petals: PetalSpec[] = [];
  const layerLengths = [1.55, 1.95, 2.35, 2.75, 3.15];
  const layerWidths = [1.35, 1.8, 2.25, 2.65, 3.05];

  for (let layer = 0; layer < LAYER_COUNTS.length; layer++) {
    const count = LAYER_COUNTS[layer];
    const phase = (layer * GOLDEN_OFFSET) % (2 * PI);
    for (let i = 0; i < count; i++) {
      const azimuth = (phase + (i * 2 * PI) / count) % (2 * PI);
      petals.push({
        layer,
        azimuth,
        length: layerLengths[layer],
        width: layerWidths[layer],
      });
    }
  }
  return petals;
}

function buildLeaves(): LeafSpec[] {
  const leaves: LeafSpec[] = [
    { kind: 'leaf', attachY: -2.4, azimuth: 0.55, length: 2.25, width: 1.2 },
    { kind: 'leaf', attachY: -4.2, azimuth: 3.7, length: 2.5, width: 1.3 },
  ];
  const sepalCount = 5;
  for (let i = 0; i < sepalCount; i++) {
    leaves.push({
      kind: 'sepal',
      attachY: 0,
      azimuth: (i * 2 * PI) / sepalCount + 0.3,
      length: 1.25,
      width: 0.48,
    });
  }
  return leaves;
}

export const PETALS: PetalSpec[] = buildPetals();
export const LEAVES: LeafSpec[] = buildLeaves();

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  if (len < 1e-8) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function makeFrame(pos: Vec3, du: Vec3, dv: Vec3): SurfacePoint {
  const tangent = normalize3(du);
  const rawNormal = normalize3(cross3(du, dv));
  const proj = dot3(rawNormal, tangent);
  const normal = normalize3([
    rawNormal[0] - tangent[0] * proj,
    rawNormal[1] - tangent[1] * proj,
    rawNormal[2] - tangent[2] * proj,
  ]);
  return { position: pos, tangent, normal };
}

function stemCenter(t: number): Vec3 {
  const cx = Math.sin(t * 2.4) * SHAPE.STEM_CURVE_X * t;
  const cz = (Math.cos(t * 1.8) - 1.0) * SHAPE.STEM_CURVE_Z * t;
  const cy = -t * STEM_LENGTH;
  return [cx, cy, cz];
}

function petalPos(p: PetalSpec, u: number, v: number, open: number): Vec3 {
  const layerFrac = p.layer / 4.0;
  const baseR = mix(
    mix(SHAPE.BUD_BASE_R_IN, SHAPE.BUD_BASE_R_OUT, layerFrac),
    mix(SHAPE.BLOOM_BASE_R_IN, SHAPE.BLOOM_BASE_R_OUT, layerFrac),
    open,
  );
  const tilt = mix(
    mix(SHAPE.BUD_TILT_IN, SHAPE.BUD_TILT_OUT, layerFrac),
    mix(SHAPE.BLOOM_TILT_IN, SHAPE.BLOOM_TILT_OUT, layerFrac),
    open,
  );
  const bend = mix(
    mix(SHAPE.BUD_BEND_IN, SHAPE.BUD_BEND_OUT, layerFrac),
    mix(SHAPE.BLOOM_BEND_IN, SHAPE.BLOOM_BEND_OUT, layerFrac),
    open,
  );
  const curl = mix(0.0, mix(SHAPE.BLOOM_CURL_IN, SHAPE.BLOOM_CURL_OUT, layerFrac), open);

  let r = baseR;
  let y = 0.0;
  const ds = (p.length * u) / 6.0;
  for (let i = 0; i < 6; i++) {
    const s = ((i + 0.5) * u) / 6.0;
    const ang = tilt + bend * s + curl * s * s;
    r += Math.sin(ang) * ds;
    y += Math.cos(ang) * ds;
  }

  const endAng = tilt + bend * u + curl * u * u;
  const widthEnv = Math.pow(Math.sin(PI * Math.pow(clamp(u, 0.001, 0.999), 0.46)), 0.48);
  const halfW = p.width * 0.5 * widthEnv;
  const lat = v * halfW;

  const cup = mix(SHAPE.BUD_CUP, SHAPE.BLOOM_CUP, open) * (v * v) * widthEnv * p.width * 0.35;
  const ruffle =
    Math.sin(v * SHAPE.RUFFLE_FREQ + p.layer * 1.3) * SHAPE.RUFFLE_AMP * open * u * u * Math.abs(v);

  const normalShift = -cup + ruffle;
  r += Math.cos(endAng) * normalShift;
  y += -Math.sin(endAng) * normalShift;
  y = Math.max(0.0, y);

  const wrap = mix(SHAPE.BUD_WRAP, SHAPE.BLOOM_WRAP, open);
  const rSafe = Math.max(r, 0.34);
  const dPhi = (lat * wrap) / rSafe;
  const flatLat = lat * (1.0 - wrap);

  const phi = p.azimuth + dPhi;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);

  const x = r * cosP - flatLat * sinP;
  const z = r * sinP + flatLat * cosP;
  return [x, y, z];
}

export function petalPoint(p: PetalSpec, u: number, v: number, open: number): SurfacePoint {
  const eps = 0.002;
  const u0 = clamp(u - eps, 0.0, 1.0);
  const u1 = clamp(u + eps, 0.0, 1.0);
  const v0 = clamp(v - eps, -1.0, 1.0);
  const v1 = clamp(v + eps, -1.0, 1.0);

  const pos = petalPos(p, u, v, open);
  const du = sub3(petalPos(p, u1, v, open), petalPos(p, u0, v, open));
  const dv = sub3(petalPos(p, u, v1, open), petalPos(p, u, v0, open));
  return makeFrame(pos, du, dv);
}

function stemPos(t: number, theta: number): Vec3 {
  const c = stemCenter(t);
  const rad = STEM_RADIUS * (0.85 + 0.45 * t);
  return [c[0] + Math.cos(theta) * rad, c[1], c[2] + Math.sin(theta) * rad];
}

export function stemPoint(t: number, theta: number): SurfacePoint {
  const eps = 0.002;
  const t0 = clamp(t - eps, 0.0, 1.0);
  const t1 = clamp(t + eps, 0.0, 1.0);
  const pos = stemPos(t, theta);
  const du = sub3(stemPos(t1, theta), stemPos(t0, theta));
  const dv = sub3(stemPos(t, theta + eps), stemPos(t, theta - eps));
  return makeFrame(pos, du, dv);
}

function leafPos(l: LeafSpec, u: number, v: number, open: number): Vec3 {
  const isSepal = l.kind === 'sepal';
  const tilt = isSepal ? mix(SHAPE.SEPAL_BUD_TILT, SHAPE.SEPAL_BLOOM_TILT, open) : SHAPE.LEAF_TILT;
  const bend = isSepal ? mix(SHAPE.SEPAL_BUD_BEND, SHAPE.SEPAL_BLOOM_BEND, open) : SHAPE.LEAF_DROOP;

  const baseT = clamp(-l.attachY / STEM_LENGTH, 0.0, 1.0);
  const baseCenter = stemCenter(baseT);
  const baseR = isSepal ? SHAPE.SEPAL_BASE_R : STEM_RADIUS * (0.85 + 0.45 * baseT);

  let r = baseR;
  let y = baseCenter[1];
  const ds = (l.length * u) / 4.0;
  for (let i = 0; i < 4; i++) {
    const s = ((i + 0.5) * u) / 4.0;
    const ang = tilt + bend * s;
    r += Math.sin(ang) * ds;
    y += Math.cos(ang) * ds;
  }

  const endAng = tilt + bend * u;
  const widthEnv = Math.sin(PI * Math.pow(clamp(u, 0.001, 0.999), 0.72));
  const lat = v * l.width * 0.5 * widthEnv;
  const fold = SHAPE.LEAF_FOLD * Math.abs(v) * widthEnv * l.width;

  r += Math.cos(endAng) * fold;
  y += -Math.sin(endAng) * fold;

  const cosP = Math.cos(l.azimuth);
  const sinP = Math.sin(l.azimuth);
  const x = baseCenter[0] + r * cosP - lat * sinP;
  const z = baseCenter[2] + r * sinP + lat * cosP;
  return [x, y, z];
}

export function leafPoint(l: LeafSpec, u: number, v: number, open: number): SurfacePoint {
  const eps = 0.002;
  const u0 = clamp(u - eps, 0.0, 1.0);
  const u1 = clamp(u + eps, 0.0, 1.0);
  const v0 = clamp(v - eps, -1.0, 1.0);
  const v1 = clamp(v + eps, -1.0, 1.0);

  const pos = leafPos(l, u, v, open);
  const du = sub3(leafPos(l, u1, v, open), leafPos(l, u0, v, open));
  const dv = sub3(leafPos(l, u, v1, open), leafPos(l, u, v0, open));
  return makeFrame(pos, du, dv);
}

export function shapeDefines(): string {
  return Object.entries(SHAPE)
    .map(([key, value]) => {
      const formatted = Number.isInteger(value) ? `${value}.0` : `${value}`;
      return `#define SHAPE_${key} ${formatted}`;
    })
    .join('\n')
    .concat('\n');
}
