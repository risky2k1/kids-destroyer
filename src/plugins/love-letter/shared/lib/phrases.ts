import rawData from '../data/LanguageData.json';

export interface LanguageEntry {
  lang: string;
  text: string;
}

export const LANGUAGE_DATA: LanguageEntry[] = rawData;

export function findEntryByLang(
  data: readonly LanguageEntry[],
  lang: string,
): LanguageEntry | undefined {
  if (data.length === 0) return undefined;
  return data.find((entry) => entry.lang === lang) ?? data[0];
}

export function createPhraseDrawer(
  data: readonly LanguageEntry[],
  rand: () => number,
): () => LanguageEntry {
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
