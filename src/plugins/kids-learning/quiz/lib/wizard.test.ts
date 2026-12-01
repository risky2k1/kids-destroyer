import { describe, expect, it } from 'vitest';
import {
  appendUniqueItems,
  autoPickRequestSchema,
  hasAnyRuleOverlap,
  ruleSpecificity,
  rulesOverlap,
  swapItemAt,
  type WizardItem,
} from './wizard';

const UUID_1 = '11111111-1111-4111-8111-111111111111';
const UUID_2 = '22222222-2222-4222-8222-222222222222';
const UUID_3 = '33333333-3333-4333-8333-333333333333';

function makeItem(id: string, points = 1): WizardItem {
  return {
    questionId: id,
    prompt: `Prompt ${id}`,
    type: 'mcq',
    typeName: 'Trắc nghiệm',
    topicId: null,
    difficulty: 'medium',
    points,
  };
}

describe('rulesOverlap', () => {
  it('returns true when wildcards intersect concrete constraints on different fields', () => {
    expect(
      rulesOverlap(
        { topicId: null, type: 'mcq', difficulty: null },
        { topicId: UUID_1, type: null, difficulty: 'easy' },
      ),
    ).toBe(true);
  });

  it('returns false when types differ', () => {
    expect(
      rulesOverlap(
        { topicId: null, type: 'mcq', difficulty: null },
        { topicId: null, type: 'fill', difficulty: null },
      ),
    ).toBe(false);
  });

  it('returns false when topics or difficulties differ', () => {
    expect(
      rulesOverlap(
        { topicId: UUID_1, type: null, difficulty: null },
        { topicId: UUID_2, type: null, difficulty: null },
      ),
    ).toBe(false);
    expect(
      rulesOverlap(
        { topicId: null, type: null, difficulty: 'easy' },
        { topicId: null, type: null, difficulty: 'hard' },
      ),
    ).toBe(false);
  });
});

describe('hasAnyRuleOverlap', () => {
  it('returns false for fewer than two rules or disjoint rules', () => {
    expect(hasAnyRuleOverlap([])).toBe(false);
    expect(hasAnyRuleOverlap([{ topicId: null, type: null, difficulty: null }])).toBe(false);
    expect(
      hasAnyRuleOverlap([
        { topicId: null, type: 'mcq', difficulty: null },
        { topicId: null, type: 'fill', difficulty: null },
      ]),
    ).toBe(false);
  });

  it('returns true when any pair overlaps', () => {
    expect(
      hasAnyRuleOverlap([
        { topicId: null, type: 'fill', difficulty: null },
        { topicId: null, type: 'mcq', difficulty: null },
        { topicId: UUID_1, type: null, difficulty: 'easy' },
      ]),
    ).toBe(true);
  });
});

describe('ruleSpecificity', () => {
  it('scores more non-null constraints higher so narrowest rules run first', () => {
    const broad = ruleSpecificity({ topicId: null, type: null, difficulty: null });
    const one = ruleSpecificity({ topicId: UUID_1, type: null, difficulty: null });
    const two = ruleSpecificity({ topicId: UUID_1, type: 'mcq', difficulty: null });
    const three = ruleSpecificity({ topicId: UUID_1, type: 'mcq', difficulty: 'hard' });

    expect(broad).toBe(0);
    expect(one).toBeGreaterThan(broad);
    expect(two).toBeGreaterThan(one);
    expect(three).toBeGreaterThan(two);
  });
});

describe('appendUniqueItems', () => {
  it('skips duplicates already in current or repeated in incoming while preserving order', () => {
    const itemA = makeItem(UUID_1);
    const itemB = makeItem(UUID_2);
    const itemC = makeItem(UUID_3);

    const result = appendUniqueItems([itemA, itemB], [itemB, itemC, itemA, itemC]);
    expect(result).toEqual([itemA, itemB, itemC]);
  });
});

describe('swapItemAt', () => {
  it('replaces the item at index while preserving original points and not mutating current', () => {
    const original = [makeItem(UUID_1, 2), makeItem(UUID_2, 5)];
    const replacement = makeItem(UUID_3, 1);

    const result = swapItemAt(original, 1, replacement);
    expect(result).toEqual([original[0], { ...replacement, points: 5 }]);
    expect(original[1].questionId).toBe(UUID_2);
  });

  it('ignores out-of-bounds indices', () => {
    const original = [makeItem(UUID_1, 2)];
    const replacement = makeItem(UUID_3, 1);

    expect(swapItemAt(original, -1, replacement)).toBe(original);
    expect(swapItemAt(original, 1, replacement)).toBe(original);
    expect(swapItemAt(original, 0.5, replacement)).toBe(original);
  });
});

describe('autoPickRequestSchema', () => {
  const validRule = {
    id: 'rule-1',
    topicId: null,
    type: 'mcq',
    difficulty: 'medium' as const,
    count: 5,
    points: 1,
  };

  const validRequest = {
    subjectId: UUID_1,
    gradeId: UUID_2,
    scope: 'systemOrMine' as const,
    excludeIds: [UUID_3],
    rules: [validRule],
  };

  it('accepts a valid request', () => {
    expect(autoPickRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it('rejects count < 1, count > 50, or empty rules', () => {
    expect(
      autoPickRequestSchema.safeParse({
        ...validRequest,
        rules: [{ ...validRule, count: 0 }],
      }).success,
    ).toBe(false);

    expect(
      autoPickRequestSchema.safeParse({
        ...validRequest,
        rules: [{ ...validRule, count: 51 }],
      }).success,
    ).toBe(false);

    expect(
      autoPickRequestSchema.safeParse({
        ...validRequest,
        rules: [],
      }).success,
    ).toBe(false);
  });
});
