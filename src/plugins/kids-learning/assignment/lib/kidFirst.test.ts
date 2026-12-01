import { describe, expect, it } from 'vitest';
import { gradeIdsForKids, gradeMismatches, nextGradeFilter } from './kidFirst';

const KIDS = [
  { id: 'k1', name: 'An', gradeId: 'g2', gradeName: 'Lớp 2' },
  { id: 'k2', name: 'Bình', gradeId: 'g2', gradeName: 'Lớp 2' },
  { id: 'k3', name: 'Chi', gradeId: 'g3', gradeName: 'Lớp 3' },
];

describe('gradeIdsForKids', () => {
  it('returns empty array when no kids are selected', () => {
    expect(gradeIdsForKids(KIDS, [])).toEqual([]);
  });

  it('deduplicates when two selected kids share the same grade', () => {
    expect(gradeIdsForKids(KIDS, ['k1', 'k2'])).toEqual(['g2']);
  });

  it('returns both grade ids in kid order when kids have different grades', () => {
    expect(gradeIdsForKids(KIDS, ['k3', 'k1'])).toEqual(['g2', 'g3']);
  });
});

describe('nextGradeFilter', () => {
  it('returns autoGradeIds when filter has not been touched', () => {
    expect(nextGradeFilter({ gradeIds: ['g3'], touched: false }, ['g2'])).toEqual(['g2']);
  });

  it('keeps state.gradeIds when filter has been manually touched', () => {
    expect(nextGradeFilter({ gradeIds: ['g3'], touched: true }, ['g2'])).toEqual(['g3']);
  });
});

describe('gradeMismatches', () => {
  it('returns only selected kids whose grade differs from quizGradeId', () => {
    expect(gradeMismatches(KIDS, ['k1', 'k3'], 'g2')).toEqual([
      { kidName: 'Chi', kidGrade: 'Lớp 3' },
    ]);
  });

  it('returns empty array when all selected kids match quizGradeId', () => {
    expect(gradeMismatches(KIDS, ['k1', 'k2'], 'g2')).toEqual([]);
  });

  it('returns empty array when no kids are selected', () => {
    expect(gradeMismatches(KIDS, [], 'g2')).toEqual([]);
  });
});
