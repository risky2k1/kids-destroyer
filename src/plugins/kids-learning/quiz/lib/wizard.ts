import { z } from 'zod';
import type { Difficulty } from '@/plugins/kids-learning/question-bank';

export type WizardItem = {
  questionId: string;
  prompt: string;
  type: string;
  typeName: string;
  topicId: string | null;
  difficulty: Difficulty;
  points: number;
};

export type AutoPickRule = {
  id: string;
  topicId: string | null;
  type: string | null;
  difficulty: Difficulty | null;
  count: number;
  points: number;
};

export const wizardScopeSchema = z.enum(['all', 'system', 'parent', 'systemOrMine', 'mine']);
export type WizardScope = z.infer<typeof wizardScopeSchema>;

export const difficultySchema = z.enum(['easy', 'medium', 'hard']);

export const autoPickRuleSchema = z.object({
  id: z.string().min(1),
  topicId: z.uuid().nullable(),
  type: z.string().min(1).nullable(),
  difficulty: difficultySchema.nullable(),
  count: z.number().int().min(1, 'Số câu tối thiểu là 1').max(50, 'Tối đa 50 câu mỗi dòng'),
  points: z.number().positive('Điểm phải lớn hơn 0'),
});

export const autoPickRequestSchema = z.object({
  subjectId: z.uuid(),
  gradeId: z.uuid(),
  scope: wizardScopeSchema,
  excludeIds: z.array(z.uuid()),
  rules: z
    .array(autoPickRuleSchema)
    .min(1, 'Cần ít nhất 1 dòng quy tắc')
    .max(20, 'Tối đa 20 dòng quy tắc'),
});

/** Counts non-null constraints so narrower auto-pick rules execute first. */
export function ruleSpecificity(
  rule: Pick<AutoPickRule, 'topicId' | 'type' | 'difficulty'>,
): number {
  return (
    (rule.topicId !== null ? 1 : 0) +
    (rule.type !== null ? 1 : 0) +
    (rule.difficulty !== null ? 1 : 0)
  );
}

function dimensionOverlaps(a: string | null, b: string | null): boolean {
  return a === null || b === null || a === b;
}

/** Returns true when two auto-pick rules can match overlapping questions. */
export function rulesOverlap(
  a: Pick<AutoPickRule, 'topicId' | 'type' | 'difficulty'>,
  b: Pick<AutoPickRule, 'topicId' | 'type' | 'difficulty'>,
): boolean {
  return (
    dimensionOverlaps(a.topicId, b.topicId) &&
    dimensionOverlaps(a.type, b.type) &&
    dimensionOverlaps(a.difficulty, b.difficulty)
  );
}

/** Returns true if any two rules in the list can match overlapping questions. */
export function hasAnyRuleOverlap(
  rules: Pick<AutoPickRule, 'topicId' | 'type' | 'difficulty'>[],
): boolean {
  for (let i = 0; i < rules.length; i += 1) {
    for (let j = i + 1; j < rules.length; j += 1) {
      if (rulesOverlap(rules[i], rules[j])) return true;
    }
  }
  return false;
}

/** Appends incoming items that are not already present in current, preserving order. */
export function appendUniqueItems(current: WizardItem[], incoming: WizardItem[]): WizardItem[] {
  const seen = new Set(current.map((item) => item.questionId));
  const added: WizardItem[] = [];
  for (const item of incoming) {
    if (seen.has(item.questionId)) continue;
    seen.add(item.questionId);
    added.push(item);
  }
  return added.length === 0 ? current : [...current, ...added];
}

/** Replaces the item at index while preserving the slot's points; ignores out-of-bounds index. */
export function swapItemAt(
  current: WizardItem[],
  index: number,
  replacement: WizardItem,
): WizardItem[] {
  if (!Number.isInteger(index) || index < 0 || index >= current.length) return current;
  const next = current.slice();
  next[index] = { ...replacement, points: current[index].points };
  return next;
}
