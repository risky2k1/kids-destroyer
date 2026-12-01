import { z } from 'zod';

export const bulkInput = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('difficulty'),
    ids: z.array(z.uuid()).min(1).max(50),
    difficulty: z.enum(['easy', 'medium', 'hard']),
  }),
  z.object({
    op: z.literal('topic'),
    ids: z.array(z.uuid()).min(1).max(50),
    topicId: z.uuid().nullable(),
  }),
  z.object({
    op: z.literal('archive'),
    ids: z.array(z.uuid()).min(1).max(50),
  }),
]);

export type BulkInput = z.infer<typeof bulkInput>;

export type BulkCandidateRow = {
  id: string;
  subjectId: string;
  gradeId: string;
  createdBy: string;
  archivedAt: string | null;
};

export type BulkTopicTarget = {
  subjectId: string;
  gradeId: string;
} | null;

/** Formats a Vietnamese summary toast message for bulk question updates. */
export function summarizeBulkResult(updated: number, skipped: number): string {
  if (skipped > 0) {
    return `Đã cập nhật ${updated} câu (bỏ qua ${skipped} câu không hợp lệ hoặc đang khóa)`;
  }
  return `Đã cập nhật ${updated} câu`;
}

/** Filters requested question IDs to unlocked, non-archived rows the user may update. */
export function filterEligibleQuestionIds(params: {
  requestedIds: string[];
  rows: BulkCandidateRow[];
  userId: string;
  canManage: boolean;
  lockedIds: ReadonlySet<string>;
  op: BulkInput['op'];
  targetTopic?: BulkTopicTarget;
}): string[] {
  const byId = new Map(params.rows.map((row) => [row.id, row]));
  const eligible: string[] = [];

  for (const id of new Set(params.requestedIds)) {
    const row = byId.get(id);
    if (!row || row.archivedAt !== null) continue;
    if (!params.canManage && row.createdBy !== params.userId) continue;
    if (params.lockedIds.has(id)) continue;
    if (
      params.op === 'topic' &&
      params.targetTopic &&
      (row.subjectId !== params.targetTopic.subjectId || row.gradeId !== params.targetTopic.gradeId)
    ) {
      continue;
    }
    eligible.push(id);
  }

  return eligible;
}
