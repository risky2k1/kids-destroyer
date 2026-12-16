import {
  createPhraseDrawer,
  findEntryByLang,
  mulberry32,
  type LanguageEntry,
  type Vec3,
} from '@/plugins/love-letter/shared';
import {
  TIERS,
  buildBaubles,
  cloudSample,
  foliageSample,
  ornamentSample,
  snowSample,
  starCoreSample,
  starRaySample,
  trunkSample,
} from './tree';

export type TreeRegion =
  'cloud' | 'snow' | 'trunk' | 'foliage' | 'ornament' | 'starCore' | 'starRays';

export const REGION_CODE: Record<TreeRegion, number> = {
  cloud: 0,
  snow: 1,
  trunk: 2,
  foliage: 3,
  ornament: 4,
  starCore: 5,
  starRays: 6,
};

export const REGION_COUNTS: Record<TreeRegion, number> = {
  cloud: 2400,
  snow: 2200,
  trunk: 1500,
  foliage: 12600,
  ornament: 2535,
  starCore: 1,
  starRays: 950,
};

export const PARTICLE_COUNT = 22186;

export interface TreeParticleSeed {
  text: string;
  language: string;
  region: TreeRegion;
  target: Vec3;
  origin: Vec3;
  basisX: Vec3;
  basisZ: Vec3;
  meta: [number, number, number, number];
  size: number;
  delay: number;
  tint: number;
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

export function generateTreeParticles(
  data: readonly LanguageEntry[],
  seed: number,
): TreeParticleSeed[] {
  if (data.length === 0) return [];
  const rand = mulberry32(seed);
  const drawPhrase = createPhraseDrawer(data, rand);
  const result: TreeParticleSeed[] = [];

  // 0. Cloud (2400)
  for (let i = 0; i < REGION_COUNTS.cloud; i++) {
    const entry = drawPhrase();
    const s = cloudSample(rand);
    result.push({
      text: entry.text,
      language: entry.lang,
      region: 'cloud',
      ...s,
      size: 0.075 + rand() * 0.055,
      delay: rand(),
      tint: rand() * 2 - 1,
    });
  }

  // 1. Snow (2200)
  for (let i = 0; i < REGION_COUNTS.snow; i++) {
    const entry = drawPhrase();
    const s = snowSample(rand);
    result.push({
      text: entry.text,
      language: entry.lang,
      region: 'snow',
      ...s,
      size: 0.055 + rand() * 0.045,
      delay: rand(),
      tint: rand() * 2 - 1,
    });
  }

  // 2. Trunk (1500) — stratified rows/cols around tapered cylinder
  const trunkTotal = REGION_COUNTS.trunk;
  const trunkCols = Math.max(6, Math.round(Math.sqrt(trunkTotal * 0.24)));
  const trunkRows = Math.max(1, Math.ceil(trunkTotal / trunkCols));
  for (let i = 0; i < trunkTotal; i++) {
    const entry = drawPhrase();
    const row = Math.floor(i / trunkCols);
    const col = i % trunkCols;
    const hNorm = Math.min(0.995, Math.max(0.005, (row + 0.15 + rand() * 0.7) / trunkRows));
    const theta = ((col + rand() * 0.85) / trunkCols) * Math.PI * 2;
    const s = trunkSample(hNorm, theta);
    result.push({
      text: entry.text,
      language: entry.lang,
      region: 'trunk',
      ...s,
      size: 0.052 + rand() * 0.024,
      delay: rand(),
      tint: rand() * 2 - 1,
    });
  }

  // 3. Foliage (12600) — allocated across 6 tiers by lateral cone area
  const tierWeights = TIERS.map((t) => (t.baseR + t.topR) * (t.topY - t.baseY));
  const foliageCounts = allocateByWeight(tierWeights, REGION_COUNTS.foliage);
  for (let k = 0; k < TIERS.length; k++) {
    const n = foliageCounts[k];
    for (let i = 0; i < n; i++) {
      const entry = drawPhrase();
      const s = foliageSample(k, rand);
      result.push({
        text: entry.text,
        language: entry.lang,
        region: 'foliage',
        ...s,
        size: 0.05 + rand() * 0.028,
        delay: rand(),
        tint: rand() * 2 - 1,
      });
    }
  }

  // 4. Ornaments (2535) — 65% bauble clusters + 35% spiral garlands, strictly landing post-tier
  const baubles = buildBaubles(rand);
  const baubleTotal = Math.round(REGION_COUNTS.ornament * 0.65);
  const garlandTotal = REGION_COUNTS.ornament - baubleTotal;
  const baubleWeights = baubles.map((b) => b.radius * b.radius);
  const baubleCounts = allocateByWeight(baubleWeights, baubleTotal);

  for (let bIdx = 0; bIdx < baubles.length; bIdx++) {
    const bauble = baubles[bIdx];
    const n = baubleCounts[bIdx];
    // Cluster each bauble's words to land together within a tight 0.15s beat
    const baubleDelayBase = rand() * 0.85;
    for (let i = 0; i < n; i++) {
      const entry = drawPhrase();
      const delay = Math.min(1, baubleDelayBase + rand() * 0.15);
      const s = ornamentSample(bauble.tier, delay, rand, bauble);
      result.push({
        text: entry.text,
        language: entry.lang,
        region: 'ornament',
        ...s,
        size: 0.062 + rand() * 0.033,
        delay,
        tint: rand() * 2 - 1,
      });
    }
  }

  const garlandCounts = allocateByWeight(tierWeights, garlandTotal);
  for (let k = 0; k < TIERS.length; k++) {
    const n = garlandCounts[k];
    for (let i = 0; i < n; i++) {
      const entry = drawPhrase();
      const delay = rand();
      const s = ornamentSample(k, delay, rand);
      result.push({
        text: entry.text,
        language: entry.lang,
        region: 'ornament',
        ...s,
        size: 0.062 + rand() * 0.03,
        delay,
        tint: rand() * 2 - 1,
      });
    }
  }

  // 6. Star Rays (950) — random phrases from all 117 languages
  for (let i = 0; i < REGION_COUNTS.starRays; i++) {
    const entry = drawPhrase();
    const s = starRaySample(i, rand);
    result.push({
      text: entry.text,
      language: entry.lang,
      region: 'starRays',
      ...s,
      size: 0.034 + rand() * 0.018,
      delay: rand(),
      tint: rand() * 2 - 1,
    });
  }

  // 5. Star Core (1) — dynamic lookup for lang === "Vietnamese" (never hard-coded)
  const heroEntry = findEntryByLang(data, 'Vietnamese');
  if (heroEntry) {
    const s = starCoreSample();
    result.push({
      text: heroEntry.text,
      language: heroEntry.lang,
      region: 'starCore',
      ...s,
      size: 0.24,
      delay: 0.5,
      tint: 0,
    });
  }

  return result;
}
