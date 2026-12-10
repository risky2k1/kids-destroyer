// NFD splits most Vietnamese marks off the letter, but đ/Đ is its own letter, so map it by hand.
const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();

/** Case- and diacritic-insensitive substring match. */
export const matchesQuery = (text: string, query: string): boolean =>
  fold(text).includes(fold(query));
