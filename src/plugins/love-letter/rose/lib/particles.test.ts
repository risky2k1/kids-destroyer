import { describe, expect, it } from 'vitest';
import data from '../data/LanguageData.json';
import {
  PARTICLE_COUNT,
  bloomPosition,
  budPosition,
  generateParticles,
  toWordParticle,
  type LanguageEntry,
} from './particles';

const entries: LanguageEntry[] = data;

describe('particle generator', () => {
  it('generates exactly count particles', () => {
    expect(PARTICLE_COUNT).toBe(12000);
    expect(generateParticles(entries, 1000, 1)).toHaveLength(1000);
    expect(generateParticles(entries, 22186, 1)).toHaveLength(22186);
  });

  it('splits regions about 80/10/10', () => {
    const particles = generateParticles(entries, 1000, 1);
    const petalRatio = particles.filter((p) => p.region === 'petal').length / particles.length;
    const stemRatio = particles.filter((p) => p.region === 'stem').length / particles.length;
    const leafRatio = particles.filter((p) => p.region === 'leaf').length / particles.length;

    expect(petalRatio).toBeGreaterThanOrEqual(0.75);
    expect(petalRatio).toBeLessThanOrEqual(0.85);
    expect(stemRatio).toBeGreaterThanOrEqual(0.07);
    expect(stemRatio).toBeLessThanOrEqual(0.13);
    expect(leafRatio).toBeGreaterThanOrEqual(0.07);
    expect(leafRatio).toBeLessThanOrEqual(0.13);
  });

  it('uses every phrase', () => {
    const particles = generateParticles(entries, 1000, 1);
    const used = new Set(particles.map((p) => p.text));
    const expected = new Set(entries.map((e) => e.text));
    expect(used).toEqual(expected);
  });

  it('mixes languages: no run of the same language longer than 2', () => {
    const particles = generateParticles(entries, 1000, 1);
    let run = 1;
    for (let i = 1; i < particles.length; i++) {
      if (particles[i].language === particles[i - 1].language) {
        run += 1;
      } else {
        run = 1;
      }
      expect(run).toBeLessThanOrEqual(2);
    }
  });

  it('is deterministic per seed and differs across seeds', () => {
    const a = generateParticles(entries, 200, 42);
    const b = generateParticles(entries, 200, 42);
    const c = generateParticles(entries, 200, 99);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('works with a single entry', () => {
    const single: LanguageEntry[] = [{ lang: 'Vietnamese', text: 'Tôi yêu em' }];
    const particles = generateParticles(single, 120, 3);
    expect(particles).toHaveLength(120);
    expect(particles.every((p) => p.text === 'Tôi yêu em')).toBe(true);
  });

  it('dedupes nothing but tolerates duplicate texts', () => {
    const dupes: LanguageEntry[] = [
      { lang: 'Vietnamese', text: 'Tôi yêu em' },
      { lang: 'Vietnamese', text: 'Tôi yêu em' },
      { lang: 'English', text: 'I love you' },
    ];
    const particles = generateParticles(dupes, 150, 5);
    expect(particles).toHaveLength(150);
  });

  it('bud and bloom positions differ for petals and match for stem', () => {
    const particles = generateParticles(entries, 300, 1);
    const petal = particles.find((p) => p.region === 'petal')!;
    const stem = particles.find((p) => p.region === 'stem')!;

    const pBud = budPosition(petal);
    const pBloom = bloomPosition(petal);
    const pDist = Math.hypot(pBloom[0] - pBud[0], pBloom[1] - pBud[1], pBloom[2] - pBud[2]);
    expect(pDist).toBeGreaterThan(0.05);

    expect(budPosition(stem)).toEqual(bloomPosition(stem));

    const wp = toWordParticle(petal, 1);
    expect(wp.text).toBe(petal.text);
    expect(wp.region).toBe('petal');
  });

  it('uv stays inside the surface domain', () => {
    const particles = generateParticles(entries, 500, 1);
    for (const p of particles) {
      if (p.region === 'stem') {
        expect(p.uv[0]).toBeGreaterThanOrEqual(0);
        expect(p.uv[0]).toBeLessThanOrEqual(1);
      } else {
        expect(p.uv[0]).toBeGreaterThanOrEqual(0);
        expect(p.uv[0]).toBeLessThanOrEqual(1);
        expect(p.uv[1]).toBeGreaterThanOrEqual(-1);
        expect(p.uv[1]).toBeLessThanOrEqual(1);
      }
    }
  });

  it('petal counts are proportional to petal area', () => {
    const particles = generateParticles(entries, 1000, 1);
    const innerCounts = new Map<number, number>();
    const outerCounts = new Map<number, number>();
    for (const p of particles) {
      if (p.region !== 'petal') continue;
      const layer = p.part[0];
      const azimuth = p.part[1];
      if (layer === 0) innerCounts.set(azimuth, (innerCounts.get(azimuth) ?? 0) + 1);
      if (layer === 4) outerCounts.set(azimuth, (outerCounts.get(azimuth) ?? 0) + 1);
    }
    const avgInner = Array.from(innerCounts.values()).reduce((s, n) => s + n, 0) / innerCounts.size;
    const avgOuter = Array.from(outerCounts.values()).reduce((s, n) => s + n, 0) / outerCounts.size;
    expect(avgOuter).toBeGreaterThan(avgInner);
  });
});
