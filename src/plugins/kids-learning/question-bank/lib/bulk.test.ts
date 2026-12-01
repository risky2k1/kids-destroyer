import { describe, expect, it } from 'vitest';
import {
  bulkInput,
  filterEligibleQuestionIds,
  summarizeBulkResult,
  type BulkCandidateRow,
} from './bulk';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

describe('bulkInput', () => {
  it('validates difficulty, topic, and archive variants', () => {
    const diff = bulkInput.safeParse({
      op: 'difficulty',
      ids: [uuid(1), uuid(2)],
      difficulty: 'hard',
    });
    expect(diff.success).toBe(true);

    const topicSet = bulkInput.safeParse({
      op: 'topic',
      ids: [uuid(1)],
      topicId: uuid(99),
    });
    expect(topicSet.success).toBe(true);

    const topicClear = bulkInput.safeParse({
      op: 'topic',
      ids: [uuid(1)],
      topicId: null,
    });
    expect(topicClear.success).toBe(true);

    const archive = bulkInput.safeParse({
      op: 'archive',
      ids: [uuid(1)],
    });
    expect(archive.success).toBe(true);
  });

  it('rejects empty ids, more than 50 ids, invalid uuids, and invalid op/difficulty', () => {
    expect(bulkInput.safeParse({ op: 'archive', ids: [] }).success).toBe(false);

    const fiftyOne = Array.from({ length: 51 }, (_, i) => uuid(i + 1));
    expect(bulkInput.safeParse({ op: 'archive', ids: fiftyOne }).success).toBe(false);

    const fifty = Array.from({ length: 50 }, (_, i) => uuid(i + 1));
    expect(bulkInput.safeParse({ op: 'archive', ids: fifty }).success).toBe(true);

    expect(
      bulkInput.safeParse({ op: 'difficulty', ids: ['not-a-uuid'], difficulty: 'easy' }).success,
    ).toBe(false);

    expect(
      bulkInput.safeParse({ op: 'difficulty', ids: [uuid(1)], difficulty: 'extreme' }).success,
    ).toBe(false);

    expect(bulkInput.safeParse({ op: 'delete', ids: [uuid(1)] }).success).toBe(false);
  });
});

describe('summarizeBulkResult', () => {
  it('formats Vietnamese summary with and without skipped count', () => {
    expect(summarizeBulkResult(18, 4)).toBe(
      'Đã cập nhật 18 câu (bỏ qua 4 câu không hợp lệ hoặc đang khóa)',
    );
    expect(summarizeBulkResult(5, 0)).toBe('Đã cập nhật 5 câu');
    expect(summarizeBulkResult(0, 3)).toBe(
      'Đã cập nhật 0 câu (bỏ qua 3 câu không hợp lệ hoặc đang khóa)',
    );
  });
});

describe('filterEligibleQuestionIds', () => {
  const userA = uuid(100);
  const userB = uuid(200);
  const sub1 = uuid(10);
  const sub2 = uuid(20);
  const grade1 = uuid(30);
  const grade2 = uuid(40);

  const rows: BulkCandidateRow[] = [
    { id: uuid(1), subjectId: sub1, gradeId: grade1, createdBy: userA, archivedAt: null },
    { id: uuid(2), subjectId: sub1, gradeId: grade1, createdBy: userB, archivedAt: null },
    { id: uuid(3), subjectId: sub1, gradeId: grade1, createdBy: userA, archivedAt: null },
    {
      id: uuid(4),
      subjectId: sub1,
      gradeId: grade1,
      createdBy: userA,
      archivedAt: '2026-12-01T00:00:00Z',
    },
    { id: uuid(5), subjectId: sub2, gradeId: grade1, createdBy: userA, archivedAt: null },
    { id: uuid(6), subjectId: sub1, gradeId: grade2, createdBy: userA, archivedAt: null },
  ];

  it('skips archived, locked, missing, and other-user rows for non-managers', () => {
    const eligible = filterEligibleQuestionIds({
      requestedIds: [uuid(1), uuid(2), uuid(3), uuid(4), uuid(999), uuid(1)],
      rows,
      userId: userA,
      canManage: false,
      lockedIds: new Set([uuid(3)]),
      op: 'difficulty',
    });
    expect(eligible).toEqual([uuid(1)]);
  });

  it('allows managers to update other users unlocked non-archived rows', () => {
    const eligible = filterEligibleQuestionIds({
      requestedIds: [uuid(1), uuid(2), uuid(3), uuid(4)],
      rows,
      userId: userA,
      canManage: true,
      lockedIds: new Set([uuid(3)]),
      op: 'archive',
    });
    expect(eligible).toEqual([uuid(1), uuid(2)]);
  });

  it('enforces matching subjectId and gradeId when assigning a topic, and allows clearing topic', () => {
    const assignTopic = filterEligibleQuestionIds({
      requestedIds: [uuid(1), uuid(5), uuid(6)],
      rows,
      userId: userA,
      canManage: true,
      lockedIds: new Set(),
      op: 'topic',
      targetTopic: { subjectId: sub1, gradeId: grade1 },
    });
    expect(assignTopic).toEqual([uuid(1)]);

    const clearTopic = filterEligibleQuestionIds({
      requestedIds: [uuid(1), uuid(5), uuid(6)],
      rows,
      userId: userA,
      canManage: true,
      lockedIds: new Set(),
      op: 'topic',
      targetTopic: null,
    });
    expect(clearTopic).toEqual([uuid(1), uuid(5), uuid(6)]);
  });
});
