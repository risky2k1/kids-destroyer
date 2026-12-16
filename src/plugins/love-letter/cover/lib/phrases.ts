import { LANGUAGE_DATA } from '@/plugins/love-letter/shared';

// Lexend covers Latin only; other scripts would fall back to mismatched system fonts at this size.
export const PHRASES = [...new Set(LANGUAGE_DATA.map((entry) => entry.text))].filter((text) =>
  /^[\p{Script=Latin}\p{P}\p{M}\s]+$/u.test(text),
);
