import type { GradeResult } from '../types';

export type ReviewTone = 'success' | 'partial' | 'danger' | 'unanswered' | 'preview';

/**
 * Determines the visual tone for an answer review block from whether a kid
 * responded and the grading result.
 */
export function reviewTone(hasResponse: boolean, result: GradeResult | undefined): ReviewTone {
  if (!result) return hasResponse ? 'danger' : 'preview';
  if (!hasResponse || result.needsManual) return 'unanswered';
  if (result.score === 1) return 'success';
  if (result.score > 0 && result.score < 1) return 'partial';
  return 'danger';
}
