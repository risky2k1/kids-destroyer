import { parseDifficulty, pointsFor } from '@/plugins/kids-learning/question-bank';

/** Maps question rows to `{ questionId, points }` in `orderedIds` order using current difficulty. */
export function itemsWithPoints(
  rows: readonly { id: string; difficulty: string }[],
  orderedIds: readonly string[],
): { questionId: string; points: number }[] {
  const byId = new Map(rows.map((row) => [row.id, row.difficulty]));
  const result: { questionId: string; points: number }[] = [];
  for (const questionId of orderedIds) {
    const difficulty = byId.get(questionId);
    if (difficulty === undefined) continue;
    result.push({ questionId, points: pointsFor(parseDifficulty(difficulty)) });
  }
  return result;
}
