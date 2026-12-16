import { describe, expect, it } from 'vitest';
import { LANGUAGE_DATA as data } from '@/plugins/love-letter/shared';
import { ambientPosition } from './formation';
import {
  PARTICLE_COUNT,
  REGION_CODE,
  bloomPosition,
  budPosition,
  generateParticles,
  surfaceAt,
  toWordParticle,
  type LanguageEntry,
} from './particles';

const entries: LanguageEntry[] = data;

describe('language data', () => {
  it('has 117 unique languages with clean NFC text', () => {
    expect(entries).toHaveLength(117);
    expect(new Set(entries.map((e) => e.lang)).size).toBe(117);
    for (const { text } of entries) {
      expect(text).not.toBe('');
      expect(text).toBe(text.trim().normalize('NFC'));
    }
  });
});

describe('particle generator', () => {
  it('generates exactly count particles', () => {
    expect(PARTICLE_COUNT).toBe(22186);
    expect(REGION_CODE.ambient).toBe(3);
    expect(generateParticles(entries, 1000, 1)).toHaveLength(1000);
    expect(generateParticles(entries, 22186, 1)).toHaveLength(22186);
  });

  it('splits regions about 74/9/9/8', () => {
    const particles = generateParticles(entries, 2000, 1);
    const petalRatio = particles.filter((p) => p.region === 'petal').length / particles.length;
    const stemRatio = particles.filter((p) => p.region === 'stem').length / particles.length;
    const leafRatio = particles.filter((p) => p.region === 'leaf').length / particles.length;
    const ambientRatio = particles.filter((p) => p.region === 'ambient').length / particles.length;

    expect(petalRatio).toBeGreaterThanOrEqual(0.7);
    expect(petalRatio).toBeLessThanOrEqual(0.78);
    expect(stemRatio).toBeGreaterThanOrEqual(0.07);
    expect(stemRatio).toBeLessThanOrEqual(0.11);
    expect(leafRatio).toBeGreaterThanOrEqual(0.07);
    expect(leafRatio).toBeLessThanOrEqual(0.11);
    expect(ambientRatio).toBeGreaterThanOrEqual(0.06);
    expect(ambientRatio).toBeLessThanOrEqual(0.1);
  });

  it('places rose scatter points in cylindrical shell r in [6.5, 16] and y in [-8, 8]', () => {
    const particles = generateParticles(entries, 1000, 1);
    for (const p of particles) {
      if (p.region === 'ambient') continue;
      const r = Math.hypot(p.scatter[0], p.scatter[2]);
      expect(r).toBeGreaterThanOrEqual(6.5);
      expect(r).toBeLessThanOrEqual(16.0);
      expect(p.scatter[1]).toBeGreaterThanOrEqual(-8.0);
      expect(p.scatter[1]).toBeLessThanOrEqual(8.0);
    }
  });

  it('keeps every ambient particle outside the rose core across time including drift', () => {
    const particles = generateParticles(entries, 1000, 1);
    const ambients = particles.filter((p) => p.region === 'ambient');
    expect(ambients.length).toBeGreaterThan(0);
    for (const p of ambients) {
      for (const time of [0, 3.5, 9.2, 18.7]) {
        const pos = ambientPosition(p.scatter, p.part, time);
        expect(Math.hypot(pos[0], pos[2])).toBeGreaterThanOrEqual(4.2);
      }
    }
  });

  it('handles ambient explicitly in surfaceAt and toWordParticle', () => {
    const particles = generateParticles(entries, 1000, 1);
    const pinkAmbient = particles.find((p) => p.region === 'ambient' && p.part[0] < 0.5)!;
    const greenAmbient = particles.find((p) => p.region === 'ambient' && p.part[0] >= 0.5)!;
    expect(pinkAmbient).toBeDefined();
    expect(greenAmbient).toBeDefined();

    const sp = surfaceAt(pinkAmbient, 0);
    expect(sp.position).toEqual(ambientPosition(pinkAmbient.scatter, pinkAmbient.part, 0));

    const wpPink = toWordParticle(pinkAmbient, 1);
    const wpGreen = toWordParticle(greenAmbient, 1);
    expect(wpPink.region).toBe('ambient');
    expect(wpPink.color.r).toBeGreaterThan(wpPink.color.g);
    expect(wpGreen.color.g).toBeGreaterThan(wpGreen.color.r);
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
      } else if (p.region === 'petal' || p.region === 'leaf') {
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
