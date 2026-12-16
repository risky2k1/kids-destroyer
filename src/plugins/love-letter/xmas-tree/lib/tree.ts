import type { Vec3 } from '@/plugins/love-letter/shared';
import { ornamentLandTime } from './timeline';

export interface TierSpec {
  tier: number;
  baseY: number;
  topY: number;
  baseR: number;
  topR: number;
  branches: number;
  droop: number;
  phase: number;
}

export interface GeomSample {
  target: Vec3;
  origin: Vec3;
  basisX: Vec3;
  basisZ: Vec3;
  meta: [number, number, number, number];
}

export const TREE_GEOM = {
  TRUNK_BOTTOM_Y: -4.2,
  TRUNK_TOP_Y: 3.1,
  TRUNK_BASE_R: 0.44,
  TRUNK_TOP_R: 0.08,
  STAR_CENTER_Y: 3.85,
  STAR_R_OUT: 1.05,
  STAR_R_IN: 0.4,
  STAR_Z_DEPTH: 0.26,
  STAR_CLEAR_R: 0.23,
  CLOUD_MIN_Y: 5.6,
  CLOUD_MAX_Y: 7.1,
  SNOW_TOP_Y: 6.0,
  SNOW_BOTTOM_Y: -4.8,
} as const;

const PI = Math.PI;
const GOLDEN_ANGLE = 2.399963229728653;

export const TIERS: readonly TierSpec[] = [
  {
    tier: 0,
    baseY: -2.75,
    topY: -0.95,
    baseR: 3.15,
    topR: 1.48,
    branches: 14,
    droop: 0.52,
    phase: 0,
  },
  {
    tier: 1,
    baseY: -1.65,
    topY: 0.15,
    baseR: 2.65,
    topR: 1.18,
    branches: 13,
    droop: 0.46,
    phase: GOLDEN_ANGLE,
  },
  {
    tier: 2,
    baseY: -0.55,
    topY: 1.15,
    baseR: 2.15,
    topR: 0.88,
    branches: 11,
    droop: 0.4,
    phase: GOLDEN_ANGLE * 2,
  },
  {
    tier: 3,
    baseY: 0.45,
    topY: 2.0,
    baseR: 1.65,
    topR: 0.62,
    branches: 10,
    droop: 0.34,
    phase: GOLDEN_ANGLE * 3,
  },
  {
    tier: 4,
    baseY: 1.35,
    topY: 2.75,
    baseR: 1.15,
    topR: 0.36,
    branches: 8,
    droop: 0.28,
    phase: GOLDEN_ANGLE * 4,
  },
  {
    tier: 5,
    baseY: 2.15,
    topY: 3.45,
    baseR: 0.68,
    topR: 0.06,
    branches: 7,
    droop: 0.2,
    phase: GOLDEN_ANGLE * 5,
  },
];

interface CloudPuff {
  center: Vec3;
  radii: Vec3;
}

const CLOUD_PUFFS: readonly CloudPuff[] = [
  { center: [-2.65, 6.22, -0.35], radii: [2.35, 0.54, 1.75] },
  { center: [0.05, 6.46, 0.2], radii: [2.85, 0.62, 1.95] },
  { center: [2.7, 6.18, -0.3], radii: [2.25, 0.52, 1.7] },
  { center: [-0.25, 6.12, -1.45], radii: [2.45, 0.48, 1.55] },
];

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-8) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function makeOrthonormal(rawX: Vec3, rawZ: Vec3): { basisX: Vec3; basisZ: Vec3 } {
  const basisX = normalize3(rawX);
  const zNorm = normalize3(rawZ);
  const proj = dot3(zNorm, basisX);
  let orthoZ: Vec3 = [
    zNorm[0] - basisX[0] * proj,
    zNorm[1] - basisX[1] * proj,
    zNorm[2] - basisX[2] * proj,
  ];
  if (Math.hypot(orthoZ[0], orthoZ[1], orthoZ[2]) < 1e-5) {
    const fallback: Vec3 = Math.abs(basisX[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    orthoZ = cross3(basisX, fallback);
  }
  return { basisX, basisZ: normalize3(orthoZ) };
}

function trunkCenter(hNorm: number): Vec3 {
  const cx = Math.sin(hNorm * 2.2) * 0.06 * hNorm;
  const cz = (Math.cos(hNorm * 1.7) - 1.0) * 0.04 * hNorm;
  const cy = mix(TREE_GEOM.TRUNK_BOTTOM_Y, TREE_GEOM.TRUNK_TOP_Y, hNorm);
  return [cx, cy, cz];
}

export function cloudSample(rand: () => number): GeomSample {
  const puffIdx = Math.floor(rand() * CLOUD_PUFFS.length);
  const puff = CLOUD_PUFFS[puffIdx];

  // Random direction on unit sphere, radius cube-rooted for even volume density
  const u = rand() * 2 - 1;
  const phi = rand() * 2 * PI;
  const sinT = Math.sqrt(Math.max(0, 1 - u * u));
  const distFrac = Math.cbrt(0.12 + 0.88 * rand());

  const x = puff.center[0] + sinT * Math.cos(phi) * puff.radii[0] * distFrac;
  const y = clamp(
    puff.center[1] + u * puff.radii[1] * distFrac,
    TREE_GEOM.CLOUD_MIN_Y,
    TREE_GEOM.CLOUD_MAX_Y,
  );
  const z = puff.center[2] + sinT * Math.sin(phi) * puff.radii[2] * distFrac;

  const edgeFade = clamp(1 - Math.pow(distFrac, 2.2) * 0.62, 0.25, 1.0);
  const driftSpeed = 0.08 + rand() * 0.07;
  const phase = rand() * 2 * PI;

  return {
    target: [x, y, z],
    origin: [x, y, z],
    basisX: [1, 0, 0],
    basisZ: [0, 0, 1],
    meta: [puffIdx, edgeFade, driftSpeed, phase],
  };
}

export function snowSample(rand: () => number): GeomSample {
  const rMin = 0.5;
  const rMax = 7.4;
  const r = Math.sqrt(rMin * rMin + rand() * (rMax * rMax - rMin * rMin));
  const theta = rand() * 2 * PI;
  const x = Math.cos(theta) * r;
  const z = Math.sin(theta) * r;
  const topY = TREE_GEOM.SNOW_TOP_Y + (rand() - 0.5) * 0.7;

  const fallSpeed = 0.045 + rand() * 0.05; // cycles per second across full fall height
  const swayAmp = 0.18 + rand() * 0.34;
  const swayFreq = 0.65 + rand() * 0.85;
  const phase = rand();

  return {
    target: [x, topY, z],
    origin: [Math.cos(theta + 1.2), topY, TREE_GEOM.SNOW_BOTTOM_Y],
    basisX: [1, 0, 0],
    basisZ: [0, 0, 1],
    meta: [fallSpeed, swayAmp, swayFreq, phase],
  };
}

export function trunkSample(hNorm: number, theta: number): GeomSample {
  const h = clamp(hNorm, 0, 1);
  const eps = 0.005;
  const h0 = clamp(h - eps, 0, 1);
  const h1 = clamp(h + eps, 0, 1);

  const c = trunkCenter(h);
  const c0 = trunkCenter(h0);
  const c1 = trunkCenter(h1);

  const rad = mix(TREE_GEOM.TRUNK_BASE_R, TREE_GEOM.TRUNK_TOP_R, Math.pow(h, 0.9));
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const target: Vec3 = [c[0] + cosT * rad, c[1], c[2] + sinT * rad];
  const tangent: Vec3 = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]];
  const normal: Vec3 = [cosT, 0, sinT];
  const { basisX, basisZ } = makeOrthonormal(tangent, normal);

  return {
    target,
    origin: [c[0], c[1] - 0.38, c[2]],
    basisX,
    basisZ,
    meta: [h, theta, 0, 0],
  };
}

export function tierSurfacePoint(
  tierIdx: number,
  h: number,
  theta: number,
  radialFrac: number,
): { pos: Vec3; origin: Vec3; basisX: Vec3; basisZ: Vec3 } {
  const spec = TIERS[tierIdx];
  const coneR = mix(spec.baseR, spec.topR, h);
  const lobeWave = 0.5 + 0.5 * Math.cos(spec.branches * (theta - spec.phase));
  const lobe = 0.78 + 0.22 * Math.pow(lobeWave, 1.35);
  const r = coneR * lobe * radialFrac;

  const baseY = mix(spec.baseY, spec.topY, h);
  const droop = spec.droop * Math.pow(radialFrac, 1.55) * (1 - h * 0.45) * (0.65 + 0.35 * lobe);
  const y = baseY - droop;

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const pos: Vec3 = [cosT * r, y, sinT * r];
  const origin: Vec3 = [0, baseY + 0.12, 0];

  // Words flow outward along drooping pine boughs
  const slopeY = -0.34 * (0.45 + 0.55 * radialFrac);
  const rawX: Vec3 = [cosT, slopeY, sinT];
  const rawZ: Vec3 = [cosT * 0.42, 0.9, sinT * 0.42];
  const { basisX, basisZ } = makeOrthonormal(rawX, rawZ);

  return { pos, origin, basisX, basisZ };
}

export function foliageSample(tierIdx: number, rand: () => number): GeomSample {
  const h = Math.pow(rand(), 0.88);
  const theta = rand() * 2 * PI;
  // Bias slightly toward outer foliage shell so tiers read crisply while keeping interior depth
  const radialFrac = 0.22 + 0.78 * Math.sqrt(rand());
  const { pos, origin, basisX, basisZ } = tierSurfacePoint(tierIdx, h, theta, radialFrac);

  return {
    target: pos,
    origin,
    basisX,
    basisZ,
    meta: [tierIdx, radialFrac, h, 0],
  };
}

export interface BaubleAnchor {
  tier: number;
  center: Vec3;
  radius: number;
  colorKind: number;
}

export function buildBaubles(rand: () => number): BaubleAnchor[] {
  const countsPerTier = [11, 10, 8, 6, 4, 3]; // 42 baubles total
  const baubles: BaubleAnchor[] = [];
  let colorCounter = 0;

  for (let tier = 0; tier < TIERS.length; tier++) {
    const count = countsPerTier[tier];
    const phase = rand() * 2 * PI;
    for (let i = 0; i < count; i++) {
      const theta = phase + (i * 2 * PI) / count + (rand() - 0.5) * 0.25;
      const h = 0.14 + rand() * 0.68;
      const { pos } = tierSurfacePoint(tier, h, theta, 0.96);
      // Push bauble center gently onto outer edge of bough
      const rHoriz = Math.hypot(pos[0], pos[2]);
      const push = rHoriz > 0.01 ? 0.08 / rHoriz : 0;
      const center: Vec3 = [pos[0] * (1 + push), pos[1], pos[2] * (1 + push)];
      const colorKind = colorCounter % 4; // balanced ruby, gold, warm white, ice blue
      colorCounter++;
      baubles.push({
        tier,
        center,
        radius: 0.11 + rand() * 0.06,
        colorKind,
      });
    }
  }

  return baubles;
}

export function ornamentSample(
  tierIdx: number,
  delay: number,
  rand: () => number,
  bauble?: BaubleAnchor,
): GeomSample {
  let target: Vec3;
  let colorKind: number;
  let isBauble: number;
  let basisX: Vec3;
  let basisZ: Vec3;

  if (bauble) {
    const u = rand() * 2 - 1;
    const phi = rand() * 2 * PI;
    const sinT = Math.sqrt(Math.max(0, 1 - u * u));
    const nx = sinT * Math.cos(phi);
    const ny = u;
    const nz = sinT * Math.sin(phi);
    target = [
      bauble.center[0] + nx * bauble.radius,
      bauble.center[1] + ny * bauble.radius,
      bauble.center[2] + nz * bauble.radius,
    ];
    colorKind = bauble.colorKind;
    isBauble = 1;
    // Vary tangent angle around the bauble sphere so words weave a round cluster instead of horizontal stripes
    const twist = (rand() - 0.5) * 1.4;
    const tangent: Vec3 = [
      -Math.sin(phi) * Math.cos(twist),
      Math.sin(twist),
      Math.cos(phi) * Math.cos(twist),
    ];
    const frame = makeOrthonormal(tangent, [nx, ny, nz]);
    basisX = frame.basisX;
    basisZ = frame.basisZ;
  } else {
    // Spiral garland ribbon wrapping around the outer skirt of tierIdx
    const h = rand();
    const strand = rand() < 0.5 ? 0 : PI;
    const turns = 1.15;
    const theta = strand + tierIdx * 1.35 + h * 2 * PI * turns + (rand() - 0.5) * 0.14;
    const { pos } = tierSurfacePoint(tierIdx, h, theta, 0.99);
    const jitter = (rand() - 0.5) * 0.06;
    target = [pos[0], pos[1] + jitter, pos[2]];
    const roll = rand();
    colorKind = roll < 0.58 ? 1 : roll < 0.85 ? 2 : roll < 0.94 ? 0 : 3; // mostly gold & warm cream
    isBauble = 0;
    const tangent: Vec3 = [-Math.sin(theta), 0.25, Math.cos(theta)];
    const normal: Vec3 = [Math.cos(theta), 0.28, Math.sin(theta)];
    const frame = makeOrthonormal(tangent, normal);
    basisX = frame.basisX;
    basisZ = frame.basisZ;
  }

  const origin: Vec3 = [
    target[0] * 0.72 + (rand() - 0.5) * 1.4,
    TREE_GEOM.CLOUD_MIN_Y + 0.1 + rand() * 0.55,
    target[2] * 0.72 + (rand() - 0.5) * 1.4,
  ];
  const landTime = ornamentLandTime(tierIdx, delay);

  return {
    target,
    origin,
    basisX,
    basisZ,
    meta: [tierIdx, colorKind, landTime, isBauble],
  };
}

export function starCoreSample(): GeomSample {
  return {
    target: [0, TREE_GEOM.STAR_CENTER_Y, 0],
    origin: [0, 6.4, 0],
    basisX: [1, 0, 0],
    basisZ: [0, 0, 1],
    meta: [0, 0, 0, 0],
  };
}

export function starEdgeRadius(deltaFromTip: number): number {
  const halfSector = PI / 5;
  const d = clamp(Math.abs(deltaFromTip), 0, halfSector);
  const sinHalf = Math.sin(halfSector);
  const denom = TREE_GEOM.STAR_R_IN * Math.sin(halfSector - d) + TREE_GEOM.STAR_R_OUT * Math.sin(d);
  return (TREE_GEOM.STAR_R_OUT * TREE_GEOM.STAR_R_IN * sinHalf) / Math.max(denom, 1e-6);
}

export function starRaySample(index: number, rand: () => number): GeomSample {
  const rayIdx = index % 5;
  const side = index % 10 < 5 ? 1 : -1; // balanced front (+1) and back (-1) facets
  const tipAngle = PI * 0.5 + rayIdx * ((2 * PI) / 5);
  const halfSector = PI / 5;

  // Bias angle slightly toward the 5 ridges so tips read bright and crisp
  const signDelta = rand() < 0.5 ? -1 : 1;
  const delta = Math.pow(rand(), 1.35) * halfSector;
  const alpha = tipAngle + signDelta * delta;

  const rEdge = starEdgeRadius(delta);
  const minSpan2D = 0.085;
  const rMin = TREE_GEOM.STAR_CLEAR_R;
  const rMax = Math.max(rMin + 0.02, rEdge - minSpan2D);
  // Spread outward along the ray while staying strictly >= STAR_CLEAR_R
  const tRadial = Math.pow(rand(), 0.78);
  const rStart = mix(rMin, rMax, tRadial);

  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const fracToEdge = rStart / rEdge;
  const z = side * TREE_GEOM.STAR_Z_DEPTH * (1 - fracToEdge);

  const target: Vec3 = [cosA * rStart, TREE_GEOM.STAR_CENTER_Y + sinA * rStart, z];
  const origin: Vec3 = [0, TREE_GEOM.STAR_CENTER_Y, 0];

  // Outward ray tangent lying flat on the 3D faceted star surface
  const rawOut: Vec3 = [cosA * rEdge, sinA * rEdge, -side * TREE_GEOM.STAR_Z_DEPTH];
  const facetLen = Math.hypot(rEdge, TREE_GEOM.STAR_Z_DEPTH);
  const radialSpan = Math.max(0.06, (1 - fracToEdge) * facetLen);

  // Compute exact outward normal of this triangular facet
  const valleyAngle = tipAngle + signDelta * halfSector;
  const tipVec: Vec3 = [
    Math.cos(tipAngle) * TREE_GEOM.STAR_R_OUT,
    Math.sin(tipAngle) * TREE_GEOM.STAR_R_OUT,
    -side * TREE_GEOM.STAR_Z_DEPTH,
  ];
  const valleyVec: Vec3 = [
    Math.cos(valleyAngle) * TREE_GEOM.STAR_R_IN,
    Math.sin(valleyAngle) * TREE_GEOM.STAR_R_IN,
    -side * TREE_GEOM.STAR_Z_DEPTH,
  ];
  let facetNormal = cross3(tipVec, valleyVec);
  if (facetNormal[2] * side < 0) {
    facetNormal = [-facetNormal[0], -facetNormal[1], -facetNormal[2]];
  }
  const { basisX, basisZ } = makeOrthonormal(rawOut, facetNormal);

  return {
    target,
    origin,
    basisX,
    basisZ,
    meta: [rayIdx, radialSpan, fracToEdge, side],
  };
}
