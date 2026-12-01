import { describe, expect, it } from 'vitest';
import { familyRow } from './familyRow';

describe('familyRow', () => {
  it('maps an empty family to empty chips', () => {
    expect(familyRow({ id: '1', name: 'Nhà A', profiles: null, kids: null })).toEqual({
      id: '1',
      name: 'Nhà A',
      parents: [],
      parentEmails: [],
      kids: [],
      grades: [],
    });
  });

  it('keeps kids in order, grades unique, and only known parent emails', () => {
    expect(
      familyRow(
        {
          id: '1',
          name: 'Nhà A',
          profiles: [
            { id: 'p1', display_name: 'Mẹ' },
            { id: 'p2', display_name: 'Bố' },
          ],
          kids: [
            { display_name: 'Na', grades: { name: 'Lớp 2' } },
            { display_name: 'Bo', grades: { name: 'Lớp 2' } },
          ],
        },
        { p1: 'me@nha.vn' },
      ),
    ).toEqual({
      id: '1',
      name: 'Nhà A',
      parents: ['Mẹ', 'Bố'],
      parentEmails: ['me@nha.vn'],
      kids: ['Na', 'Bo'],
      grades: ['Lớp 2'],
    });
  });
});
