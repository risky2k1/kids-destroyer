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
