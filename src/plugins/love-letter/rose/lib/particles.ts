import * as THREE from 'three';
import { ambientPosition } from './formation';
import { mulberry32 } from './random';
import {
  LEAVES,
  PETALS,
  leafPoint,
  petalPoint,
  stemPoint,
  type LeafSpec,
  type PetalSpec,
  type SurfacePoint,
  type Vec3,
} from './rose';

export interface LanguageEntry {
  lang: string;
  text: string;
}

export type Region = 'petal' | 'stem' | 'leaf' | 'ambient';

export const REGION_CODE: Record<Region, number> = {
  petal: 0,
  stem: 1,
  leaf: 2,
  ambient: 3,
};

export interface ParticleSeed {
  text: string;
  language: string;
  region: Region;
  part: [number, number, number, number, number];
  uv: [number, number];
  scatter: Vec3;
  size: number;
  delay: number;
  tint: number;
}

export interface WordParticle {
  text: string;
  language: string;
  position: THREE.Vector3;
  rotation: THREE.Euler;
  color: THREE.Color;
  scale: number;
  region: Region;
}

// Phase 2 full particle budget from plan.md §3 & §11 (74% petal, 9% stem, 9% leaf, 8% ambient).
export const PARTICLE_COUNT = 22186;

function estimatePetalArea(petal: PetalSpec): number {
  const nu = 8;
  const nv = 4;
  let area = 0;
  for (let iu = 0; iu < nu; iu++) {
    const u0 = iu / nu;
    const u1 = (iu + 1) / nu;
    for (let iv = 0; iv < nv; iv++) {
      const v0 = -1 + (2 * iv) / nv;
      const v1 = -1 + (2 * (iv + 1)) / nv;
      const p00 = petalPoint(petal, u0, v0, 1).position;
      const p10 = petalPoint(petal, u1, v0, 1).position;
      const p01 = petalPoint(petal, u0, v1, 1).position;
      const ax = p10[0] - p00[0];
      const ay = p10[1] - p00[1];
      const az = p10[2] - p00[2];
      const bx = p01[0] - p00[0];
      const by = p01[1] - p00[1];
      const bz = p01[2] - p00[2];
      const cx = ay * bz - az * by;
      const cy = az * bx - ax * bz;
      const cz = ax * by - ay * bx;
      area += Math.hypot(cx, cy, cz);
    }
  }
  return area;
}

function allocateByWeight(weights: number[], total: number): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || weights.length === 0) return weights.map(() => 0);
  const raw = weights.map((w) => (w / sum) * total);
  const counts = raw.map((v) => Math.floor(v));
  const remainder = total - counts.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => ({ i, frac: v - counts[i] })).sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder; k++) {
    counts[order[k % order.length].i] += 1;
  }
  return counts;
}

function createPhraseDrawer(data: LanguageEntry[], rand: () => number): () => LanguageEntry {
  let bag: LanguageEntry[] = [];
  let prev1 = '';
  let prev2 = '';

  const refill = () => {
    bag = data.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
  };

  return () => {
    if (bag.length === 0) refill();
    let pickIdx = 0;
    if (prev1 !== '' && prev1 === prev2 && bag[0].lang === prev1) {
      const alt = bag.findIndex((e, idx) => idx > 0 && e.lang !== prev1);
      if (alt !== -1) {
        pickIdx = alt;
      } else {
        refill();
        const alt2 = bag.findIndex((e) => e.lang !== prev1);
        if (alt2 !== -1) pickIdx = alt2;
      }
    }
    const [picked] = bag.splice(pickIdx, 1);
    prev2 = prev1;
    prev1 = picked.lang;
    return picked;
  };
}

function stratifiedUV(
  index: number,
  total: number,
  aspectRatio: number,
  rand: () => number,
): [number, number] {
  const rows = Math.max(1, Math.round(Math.sqrt(total * aspectRatio)));
  const cols = Math.max(1, Math.ceil(total / rows));
  const row = Math.floor(index / cols);
  const col = index % cols;
  const u = Math.min(0.985, Math.max(0.03, (row + 0.15 + rand() * 0.7) / rows));
  const vNorm = (col + 0.15 + rand() * 0.7) / cols;
  const v = Math.min(0.96, Math.max(-0.96, vNorm * 2 - 1));
  return [u, v];
}

function sampleCylindrical(
  rMin: number,
  rMax: number,
  yMin: number,
  yMax: number,
  rand: () => number,
): Vec3 {
  const theta = rand() * Math.PI * 2;
  // Sqrt distribution spreads density evenly across cylindrical ring area.
  const r = Math.sqrt(rMin * rMin + rand() * (rMax * rMax - rMin * rMin));
  const y = yMin + rand() * (yMax - yMin);
  return [Math.cos(theta) * r, y, Math.sin(theta) * r];
}

export function generateParticles(
  data: LanguageEntry[],
  count: number,
  seed: number,
): ParticleSeed[] {
  if (data.length === 0 || count <= 0) return [];
  const rand = mulberry32(seed);
  const drawPhrase = createPhraseDrawer(data, rand);
  const result: ParticleSeed[] = [];

  const petalTotal = Math.round(count * 0.74);
  const stemTotal = Math.round(count * 0.09);
  const leafTotal = Math.round(count * 0.09);
  const ambientTotal = count - petalTotal - stemTotal - leafTotal;

  const petalAreas = PETALS.map(estimatePetalArea);
  const petalCounts = allocateByWeight(petalAreas, petalTotal);

  for (let pIdx = 0; pIdx < PETALS.length; pIdx++) {
    const petal = PETALS[pIdx];
    const n = petalCounts[pIdx];
    const aspect = petal.length / Math.max(petal.width, 0.2);
    for (let i = 0; i < n; i++) {
      const entry = drawPhrase();
      const [u, v] = stratifiedUV(i, n, aspect, rand);
      result.push({
        text: entry.text,
        language: entry.lang,
        region: 'petal',
        part: [petal.layer, petal.azimuth, petal.length, petal.width, 0],
        uv: [u, v],
        scatter: sampleCylindrical(6.5, 16.0, -8.0, 8.0, rand),
        size: 0.052 + rand() * 0.026,
        delay: rand(),
        tint: rand() * 2 - 1,
      });
    }
  }

  const stemCols = Math.max(4, Math.round(Math.sqrt(stemTotal * 0.25)));
  const stemRows = Math.max(1, Math.ceil(stemTotal / stemCols));
  for (let i = 0; i < stemTotal; i++) {
    const entry = drawPhrase();
    const row = Math.floor(i / stemCols);
    const col = i % stemCols;
    const t = Math.min(0.99, Math.max(0.01, (row + 0.15 + rand() * 0.7) / stemRows));
    const theta = ((col + rand() * 0.8) / stemCols) * Math.PI * 2;
    result.push({
      text: entry.text,
      language: entry.lang,
      region: 'stem',
      part: [0, 0, 0, 0, 0],
      uv: [t, theta],
      scatter: sampleCylindrical(6.5, 16.0, -8.0, 8.0, rand),
      size: 0.056 + rand() * 0.024,
      delay: rand(),
      tint: rand() * 2 - 1,
    });
  }

  const leafWeights = LEAVES.map((l) => l.length * l.width);
  const leafCounts = allocateByWeight(leafWeights, leafTotal);
  for (let lIdx = 0; lIdx < LEAVES.length; lIdx++) {
    const leaf = LEAVES[lIdx];
    const n = leafCounts[lIdx];
    const aspect = leaf.length / Math.max(leaf.width, 0.2);
    const kindCode = leaf.kind === 'sepal' ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const entry = drawPhrase();
      const [u, v] = stratifiedUV(i, n, aspect, rand);
      result.push({
        text: entry.text,
        language: entry.lang,
        region: 'leaf',
        part: [kindCode, leaf.attachY, leaf.azimuth, leaf.length, leaf.width],
        uv: [u, v],
        scatter: sampleCylindrical(6.5, 16.0, -8.0, 8.0, rand),
        size: leaf.kind === 'sepal' ? 0.08 + rand() * 0.03 : 0.064 + rand() * 0.026,
        delay: rand(),
        tint: rand() * 2 - 1,
      });
    }
  }

  for (let i = 0; i < ambientTotal; i++) {
    const entry = drawPhrase();
    const colorCode = rand() < 0.65 ? 0 : 1; // 0 = pink, 1 = emerald/green
    const freqR = 0.22 + rand() * 0.35;
    const freqY = 0.18 + rand() * 0.32;
    const amp = 0.2 + rand() * 0.35; // <= 0.55 so r_min(5.0) - amp >= 4.45 > 4.2
    const phase = rand() * Math.PI * 2;
    result.push({
      text: entry.text,
      language: entry.lang,
      region: 'ambient',
      part: [colorCode, freqR, freqY, amp, phase],
      uv: [0.5, 0],
      scatter: sampleCylindrical(5.0, 11.5, -6.5, 5.5, rand),
      size: 0.075 + rand() * 0.055,
      delay: rand(),
      tint: rand() * 2 - 1,
    });
  }

  return result;
}

export function surfaceAt(p: ParticleSeed, open: number): SurfacePoint {
  if (p.region === 'petal') {
    const spec: PetalSpec = {
      layer: p.part[0],
      azimuth: p.part[1],
      length: p.part[2],
      width: p.part[3],
    };
    return petalPoint(spec, p.uv[0], p.uv[1], open);
  }
  if (p.region === 'stem') {
    return stemPoint(p.uv[0], p.uv[1]);
  }
  if (p.region === 'ambient') {
    return {
      position: ambientPosition(p.scatter, p.part, 0),
      tangent: [1, 0, 0],
      normal: [0, 0, 1],
    };
  }
  const spec: LeafSpec = {
    kind: p.part[0] > 0.5 ? 'sepal' : 'leaf',
    attachY: p.part[1],
    azimuth: p.part[2],
    length: p.part[3],
    width: p.part[4],
  };
  return leafPoint(spec, p.uv[0], p.uv[1], open);
}

export const budPosition = (p: ParticleSeed): Vec3 => surfaceAt(p, 0).position;
export const bloomPosition = (p: ParticleSeed): Vec3 => surfaceAt(p, 1).position;

export function toWordParticle(p: ParticleSeed, open: number): WordParticle {
  const sp = surfaceAt(p, open);
  const xAxis = new THREE.Vector3(...sp.tangent);
  const zAxis = new THREE.Vector3(...sp.normal);
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  const rotation = new THREE.Euler().setFromRotationMatrix(basis);

  let color: THREE.Color;
  if (p.region === 'petal') {
    color = new THREE.Color().setHSL(0.93 + p.tint * 0.02, 0.78, 0.52 + p.uv[0] * 0.28);
  } else if (p.region === 'stem') {
    color = new THREE.Color().setHSL(0.42 + p.tint * 0.02, 0.72, 0.42);
  } else if (p.region === 'ambient') {
    color =
      p.part[0] < 0.5
        ? new THREE.Color().setHSL(0.94 + p.tint * 0.02, 0.72, 0.65)
        : new THREE.Color().setHSL(0.41 + p.tint * 0.02, 0.68, 0.52);
  } else {
    color = new THREE.Color().setHSL(0.36 + p.tint * 0.02, 0.65, 0.45);
  }

  return {
    text: p.text,
    language: p.language,
    position: new THREE.Vector3(...sp.position),
    rotation,
    color,
    scale: p.size,
    region: p.region,
  };
}
