import { describe, expect, it } from 'vitest';
import { reviewTone } from './reviewTone';

describe('reviewTone', () => {
  it('returns preview when there is no response and no result', () => {
    expect(reviewTone(false, undefined)).toBe('preview');
  });

  it('returns unanswered when result is present but there is no response', () => {
    expect(reviewTone(false, { score: 0, needsManual: false })).toBe('unanswered');
    expect(reviewTone(false, { score: 1, needsManual: false })).toBe('unanswered');
  });

  it('returns unanswered when result.needsManual is true', () => {
    expect(reviewTone(true, { score: 0, needsManual: true })).toBe('unanswered');
    expect(reviewTone(true, { score: 1, needsManual: true })).toBe('unanswered');
    expect(reviewTone(false, { score: 0, needsManual: true })).toBe('unanswered');
  });

  it('returns success when score is 1 and not needsManual', () => {
    expect(reviewTone(true, { score: 1, needsManual: false })).toBe('success');
  });

  it('returns partial when 0 < score < 1 and not needsManual', () => {
    expect(reviewTone(true, { score: 0.5, needsManual: false })).toBe('partial');
    expect(reviewTone(true, { score: 0.01, needsManual: false })).toBe('partial');
    expect(reviewTone(true, { score: 0.99, needsManual: false })).toBe('partial');
  });

  it('returns danger otherwise (score is 0 or out of (0, 1] or missing result with response)', () => {
    expect(reviewTone(true, { score: 0, needsManual: false })).toBe('danger');
    expect(reviewTone(true, undefined)).toBe('danger');
  });
});
