import { describe, expect, it } from 'vitest';
import { quizSearchInput } from './quizSearch';

const UUID_1 = '11111111-1111-4111-8111-111111111111';

describe('quizSearchInput', () => {
  it('applies defaults for empty input', () => {
    const parsed = quizSearchInput.parse({});
    expect(parsed).toEqual({
      subjectId: undefined,
      gradeIds: [],
      q: '',
      page: 1,
    });
  });

  it('trims q and accepts valid filters', () => {
    const parsed = quizSearchInput.parse({
      subjectId: UUID_1,
      gradeIds: [UUID_1],
      q: '  Toán lớp 2  ',
      page: 3,
    });
    expect(parsed).toEqual({
      subjectId: UUID_1,
      gradeIds: [UUID_1],
      q: 'Toán lớp 2',
      page: 3,
    });
  });

  it('rejects more than 10 gradeIds', () => {
    const gradeIds = Array.from(
      { length: 11 },
      (_, i) => `11111111-1111-4111-8111-${String(i).padStart(12, '0')}`,
    );
    const result = quizSearchInput.safeParse({ gradeIds });
    expect(result.success).toBe(false);
  });

  it('rejects page 0 or negative page', () => {
    expect(quizSearchInput.safeParse({ page: 0 }).success).toBe(false);
    expect(quizSearchInput.safeParse({ page: -1 }).success).toBe(false);
  });
});
