import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { validateDraftItems } from './draft';

const mcq = {
  type: 'mcq',
  prompt: '1+1',
  content: '{"options":["1","2"],"multiple":false}',
  answer: '{"correct":[1]}',
};

const topics = [
  { id: 't1', name: 'Phép nhân' },
  { id: 't2', name: 'Thời gian' },
];

describe('validateDraftItems', () => {
  it('keeps a valid multiple-choice item and defaults missing topic/difficulty', () => {
    const result = validateDraftItems([mcq], ['mcq'], topics);
    expect(result.dropped).toBe(0);
    expect(result.items).toEqual([
      {
        type: 'mcq',
        prompt: '1+1',
        content: { options: ['1', '2'], multiple: false },
        answer: { correct: [1] },
        topicId: null,
        difficulty: 'medium',
      },
    ]);
  });

  it('maps matching topic name (trimmed, case-insensitive) to topicId and preserves valid difficulty', () => {
    const result = validateDraftItems(
      [{ ...mcq, topic: '  phép nhân ', difficulty: 'hard' }],
      ['mcq'],
      topics,
    );
    expect(result.dropped).toBe(0);
    expect(result.items[0]?.topicId).toBe('t1');
    expect(result.items[0]?.difficulty).toBe('hard');
  });

  it('sets topicId to null for unknown topic name and keeps item', () => {
    const result = validateDraftItems(
      [{ ...mcq, topic: 'Không tồn tại', difficulty: 'easy' }],
      ['mcq'],
      topics,
    );
    expect(result.dropped).toBe(0);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.topicId).toBeNull();
    expect(result.items[0]?.difficulty).toBe('easy');
  });

  it('defaults invalid or missing difficulty to medium without dropping item', () => {
    const result = validateDraftItems(
      [
        { ...mcq, difficulty: 'extreme' },
        { ...mcq, difficulty: undefined },
      ],
      ['mcq'],
      topics,
    );
    expect(result.dropped).toBe(0);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]?.difficulty).toBe('medium');
    expect(result.items[1]?.difficulty).toBe('medium');
  });

  it('drops an answer index that is out of range', () => {
    const result = validateDraftItems([{ ...mcq, answer: '{"correct":[5]}' }], ['mcq'], topics);
    expect(result.items).toEqual([]);
    expect(result.dropped).toBe(1);
  });

  it('drops a type that was not allowed', () => {
    const result = validateDraftItems([mcq], ['number'], topics);
    expect(result.items).toEqual([]);
    expect(result.dropped).toBe(1);
  });

  it('drops an item whose content is not json', () => {
    const result = validateDraftItems([{ ...mcq, content: '{' }], ['mcq'], topics);
    expect(result.items).toEqual([]);
    expect(result.dropped).toBe(1);
  });

  it('returns nothing for a non-array', () => {
    expect(validateDraftItems({ items: [] }, ['mcq'], topics)).toEqual({ items: [], dropped: 0 });
  });

  it('counts only invalid content/type/answer items as dropped, not bad topic/difficulty', () => {
    const result = validateDraftItems(
      [
        { ...mcq, topic: 'Unknown', difficulty: 'extreme' },
        { ...mcq, content: '{' },
        { ...mcq, type: 'essay' },
      ],
      ['mcq'],
      topics,
    );
    expect(result.items).toHaveLength(1);
    expect(result.dropped).toBe(2);
  });
});
