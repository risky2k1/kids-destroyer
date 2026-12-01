export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: readonly { id: Difficulty; label: string }[] = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'hard', label: 'Khó' },
];

export function parseDifficulty(value: string): Difficulty {
  return value === 'easy' || value === 'hard' ? value : 'medium';
}

export function difficultyLabel(value: string): string {
  return DIFFICULTIES.find((item) => item.id === value)?.label ?? 'Trung bình';
}

const DIFFICULTY_POINTS: Record<Difficulty, 1 | 2 | 3> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

/** Derives question weight from difficulty: easy 1, medium 2, hard 3. */
export function pointsFor(difficulty: Difficulty): 1 | 2 | 3 {
  return DIFFICULTY_POINTS[difficulty];
}

const DIFFICULTY_TONES: Record<Difficulty, 'success' | 'warning' | 'danger'> = {
  easy: 'success',
  medium: 'warning',
  hard: 'danger',
};

/** Maps difficulty to a semantic badge tone. */
export function difficultyTone(difficulty: Difficulty): 'success' | 'warning' | 'danger' {
  return DIFFICULTY_TONES[difficulty];
}
