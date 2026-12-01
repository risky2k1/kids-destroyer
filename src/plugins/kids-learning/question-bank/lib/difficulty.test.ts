import { describe, expect, it } from 'vitest';
import {
  DIFFICULTIES,
  difficultyLabel,
  difficultyTone,
  parseDifficulty,
  pointsFor,
} from './difficulty';

describe('difficulty', () => {
  it('exposes the three difficulty levels in order', () => {
    expect(DIFFICULTIES).toEqual([
      { id: 'easy', label: 'Dễ' },
      { id: 'medium', label: 'Trung bình' },
      { id: 'hard', label: 'Khó' },
    ]);
  });

  it('maps each difficulty id to its Vietnamese label', () => {
    expect(difficultyLabel('easy')).toBe('Dễ');
    expect(difficultyLabel('medium')).toBe('Trung bình');
    expect(difficultyLabel('hard')).toBe('Khó');
  });

  it('falls back to Trung bình for unknown values', () => {
    expect(difficultyLabel('extreme')).toBe('Trung bình');
    expect(difficultyLabel('')).toBe('Trung bình');
  });

  it('normalizes unknown difficulty strings to medium', () => {
    expect(parseDifficulty('easy')).toBe('easy');
    expect(parseDifficulty('medium')).toBe('medium');
    expect(parseDifficulty('hard')).toBe('hard');
    expect(parseDifficulty('extreme')).toBe('medium');
    expect(parseDifficulty('')).toBe('medium');
  });

  it('derives points from difficulty (easy 1, medium 2, hard 3)', () => {
    expect(pointsFor('easy')).toBe(1);
    expect(pointsFor('medium')).toBe(2);
    expect(pointsFor('hard')).toBe(3);
  });

  it('maps difficulty to semantic badge tone', () => {
    expect(difficultyTone('easy')).toBe('success');
    expect(difficultyTone('medium')).toBe('warning');
    expect(difficultyTone('hard')).toBe('danger');
  });
});
