import { describe, expect, it } from 'vitest';
import { LANGUAGE_DATA, findEntryByLang } from '@/plugins/love-letter/shared';
import { PARTICLE_COUNT, REGION_CODE, REGION_COUNTS, generateTreeParticles } from './particles';
import { HUSH_START, tierDone } from './timeline';
import { TREE_GEOM } from './tree';

describe('xmas-tree particle generator', () => {
  it('generates exact 22186 particles with exact per-region counts', () => {
    expect(PARTICLE_COUNT).toBe(22186);
    const particles = generateTreeParticles(LANGUAGE_DATA, 1);
    expect(particles).toHaveLength(PARTICLE_COUNT);

    for (const [region, expected] of Object.entries(REGION_COUNTS)) {
      const actual = particles.filter((p) => p.region === region).length;
      expect(actual).toBe(expected);
    }

    expect(REGION_CODE).toEqual({
      cloud: 0,
      snow: 1,
      trunk: 2,
      foliage: 3,
      ornament: 4,
      starCore: 5,
      starRays: 6,
    });
  });

  it('assigns the single starCore particle dynamically from Vietnamese entry in LanguageData', () => {
    const particles = generateTreeParticles(LANGUAGE_DATA, 1);
    const cores = particles.filter((p) => p.region === 'starCore');
    expect(cores).toHaveLength(1);

    const expected = findEntryByLang(LANGUAGE_DATA, 'Vietnamese')!;
    expect(cores[0].language).toBe(expected.lang);
    expect(cores[0].text).toBe(expected.text);
  });

  it('guarantees every ornament lands strictly after its tier finishes and by HUSH_START', () => {
    const particles = generateTreeParticles(LANGUAGE_DATA, 1);
    const ornaments = particles.filter((p) => p.region === 'ornament');
    expect(ornaments).toHaveLength(REGION_COUNTS.ornament);

    for (const p of ornaments) {
      const tier = p.meta[0];
      const landTime = p.meta[2];
      expect(landTime).toBeGreaterThanOrEqual(tierDone(tier) + 0.1 - 1e-6);
      expect(landTime).toBeLessThanOrEqual(HUSH_START + 1e-6);
    }
  });

  it('keeps every starRays anchor outside the starCore clear radius', () => {
    const particles = generateTreeParticles(LANGUAGE_DATA, 1);
    const rays = particles.filter((p) => p.region === 'starRays');
    expect(rays).toHaveLength(REGION_COUNTS.starRays);

    for (const p of rays) {
      const r2d = Math.hypot(p.target[0], p.target[1] - TREE_GEOM.STAR_CENTER_Y);
      expect(r2d).toBeGreaterThanOrEqual(TREE_GEOM.STAR_CLEAR_R - 1e-5);
      expect(p.meta[1]).toBeGreaterThan(0.05);
    }
  });

  it('uses all 117 languages, mixes without runs > 2 (excluding starCore), and is deterministic', () => {
    const a = generateTreeParticles(LANGUAGE_DATA, 7);
    const b = generateTreeParticles(LANGUAGE_DATA, 7);
    const c = generateTreeParticles(LANGUAGE_DATA, 8);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);

    const usedLanguages = new Set(a.map((p) => p.language));
    expect(usedLanguages.size).toBe(117);
    const usedTexts = new Set(a.map((p) => p.text));
    expect(usedTexts).toEqual(new Set(LANGUAGE_DATA.map((e) => e.text)));

    const nonCore = a.filter((p) => p.region !== 'starCore');
    let run = 1;
    for (let i = 1; i < nonCore.length; i++) {
      run = nonCore[i].language === nonCore[i - 1].language ? run + 1 : 1;
      expect(run).toBeLessThanOrEqual(2);
    }
  });
});
