import { describe, expect, it } from 'vitest';
import { LANGUAGE_DATA, createPhraseDrawer, findEntryByLang, type LanguageEntry } from './phrases';
import { mulberry32 } from './random';

describe('shared language phrases', () => {
  it('loads 117 unique languages from LanguageData.json', () => {
    expect(LANGUAGE_DATA).toHaveLength(117);
    expect(new Set(LANGUAGE_DATA.map((e) => e.lang)).size).toBe(117);
  });

  it('findEntryByLang locates Vietnamese entry without hard-coding text', () => {
    const entry = findEntryByLang(LANGUAGE_DATA, 'Vietnamese');
    expect(entry).toBeDefined();
    expect(entry?.lang).toBe('Vietnamese');
    expect(entry?.text.length).toBeGreaterThan(0);
  });

  it('findEntryByLang falls back to first entry when lang is missing and returns undefined for empty data', () => {
    const sample: LanguageEntry[] = [
      { lang: 'English', text: 'I love you' },
      { lang: 'French', text: "Je t'aime" },
    ];
    expect(findEntryByLang(sample, 'Klingon')).toEqual(sample[0]);
    expect(findEntryByLang([], 'Vietnamese')).toBeUndefined();
  });

  it('createPhraseDrawer mixes languages with no run longer than 2', () => {
    const draw = createPhraseDrawer(LANGUAGE_DATA, mulberry32(42));
    const drawn = Array.from({ length: 500 }, () => draw());
    let run = 1;
    for (let i = 1; i < drawn.length; i++) {
      run = drawn[i].lang === drawn[i - 1].lang ? run + 1 : 1;
      expect(run).toBeLessThanOrEqual(2);
    }
  });
});
