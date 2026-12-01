/** PostgREST `or` filter: system questions plus this user's own. */
export function scopeFilter(uid: string): string {
  return `origin.eq.system,created_by.eq.${uid}`;
}

/** Pure scope check matching `getQuestion` and `getQuestionPreview` visibility rules. */
export function canReadQuestionInScope(
  row: { origin: string; createdBy: string },
  userId: string | null,
  scope: 'all' | 'systemOrMine',
): boolean {
  if (scope === 'all') return true;
  if (!userId) return false;
  return row.origin === 'system' || row.createdBy === userId;
}
