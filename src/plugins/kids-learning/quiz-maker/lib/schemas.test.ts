import { describe, expect, it } from 'vitest';

import { draftRequest } from './schemas';

const SUBJECT = '11111111-1111-4111-8111-111111111111';
const GRADE = '22222222-2222-4222-8222-222222222222';
const TOPIC_A = '33333333-3333-4333-8333-333333333333';
const TOPIC_B = '44444444-4444-4444-8444-444444444444';

describe('draftRequest', () => {
  it('accepts an empty topicIds array', () => {
    const parsed = draftRequest.safeParse({
      subjectId: SUBJECT,
      gradeId: GRADE,
      topicIds: [],
      count: 5,
      types: ['mcq'],
      lang: 'vi',
      note: '',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.topicIds).toEqual([]);
  });

  it('defaults topicIds to empty array when omitted', () => {
    const parsed = draftRequest.safeParse({
      subjectId: SUBJECT,
      gradeId: GRADE,
      types: ['mcq'],
      lang: 'vi',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.topicIds).toEqual([]);
  });

  it('accepts 2 topic uuids', () => {
    const parsed = draftRequest.safeParse({
      subjectId: SUBJECT,
      gradeId: GRADE,
      topicIds: [TOPIC_A, TOPIC_B],
      types: ['mcq'],
      lang: 'vi',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.topicIds).toEqual([TOPIC_A, TOPIC_B]);
  });

  it('rejects 11 topic ids', () => {
    const eleven = Array.from(
      { length: 11 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    );
    const parsed = draftRequest.safeParse({
      subjectId: SUBJECT,
      gradeId: GRADE,
      topicIds: eleven,
      types: ['mcq'],
      lang: 'vi',
    });
    expect(parsed.success).toBe(false);
  });
});
