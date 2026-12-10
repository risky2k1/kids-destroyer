import { describe, expect, it } from 'vitest';
import { matchesQuery } from './search';

describe('matchesQuery', () => {
  it('ignores case, diacritics and đ', () => {
    expect(matchesQuery('Đèo Ô Quy Hồ', 'deo o quy')).toBe(true);
    expect(matchesQuery('Đèo Ô Quy Hồ', 'ĐÈO')).toBe(true);
  });
  it('empty query matches everything', () => {
    expect(matchesQuery('Sa Pa', '  ')).toBe(true);
  });
  it('rejects a non-match', () => {
    expect(matchesQuery('Sa Pa', 'ha long')).toBe(false);
  });
});
