/** Unique grade ids of selected kids, preserving the order of `kids`. */
export function gradeIdsForKids(
  kids: { id: string; gradeId: string }[],
  selectedIds: string[],
): string[] {
  const selected = new Set(selectedIds);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const kid of kids) {
    if (!selected.has(kid.id) || seen.has(kid.gradeId)) continue;
    seen.add(kid.gradeId);
    result.push(kid.gradeId);
  }
  return result;
}

/** Returns `autoGradeIds` unless the user has manually touched the grade filter. */
export function nextGradeFilter(
  state: { gradeIds: string[]; touched: boolean },
  autoGradeIds: string[],
): string[] {
  return state.touched ? state.gradeIds : autoGradeIds;
}

/** Lists selected kids whose grade differs from `quizGradeId`. */
export function gradeMismatches(
  kids: { id: string; name: string; gradeId: string; gradeName: string }[],
  selectedIds: string[],
  quizGradeId: string,
): { kidName: string; kidGrade: string }[] {
  const selected = new Set(selectedIds);
  const mismatches: { kidName: string; kidGrade: string }[] = [];
  for (const kid of kids) {
    if (!selected.has(kid.id) || kid.gradeId === quizGradeId) continue;
    mismatches.push({ kidName: kid.name, kidGrade: kid.gradeName });
  }
  return mismatches;
}
