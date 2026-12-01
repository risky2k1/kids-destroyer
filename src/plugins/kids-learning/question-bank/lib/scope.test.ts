import { describe, expect, it } from 'vitest';
import { canReadQuestionInScope, scopeFilter } from './scope';

describe('scopeFilter', () => {
  it('keeps system questions and the caller’s own', () => {
    expect(scopeFilter('u1')).toBe('origin.eq.system,created_by.eq.u1');
  });
});

describe('canReadQuestionInScope', () => {
  const systemRow = { origin: 'system', createdBy: 'admin-1' };
  const ownParentRow = { origin: 'parent', createdBy: 'u1' };
  const otherParentRow = { origin: 'parent', createdBy: 'u2' };

  it('allows reading any question under scope="all"', () => {
    expect(canReadQuestionInScope(systemRow, 'u1', 'all')).toBe(true);
    expect(canReadQuestionInScope(ownParentRow, 'u1', 'all')).toBe(true);
    expect(canReadQuestionInScope(otherParentRow, 'u1', 'all')).toBe(true);
    expect(canReadQuestionInScope(otherParentRow, null, 'all')).toBe(true);
  });

  it('allows system and own questions under scope="systemOrMine" and blocks others', () => {
    expect(canReadQuestionInScope(systemRow, 'u1', 'systemOrMine')).toBe(true);
    expect(canReadQuestionInScope(ownParentRow, 'u1', 'systemOrMine')).toBe(true);
    expect(canReadQuestionInScope(otherParentRow, 'u1', 'systemOrMine')).toBe(false);
  });

  it('denies all reads under scope="systemOrMine" when unauthenticated', () => {
    expect(canReadQuestionInScope(systemRow, null, 'systemOrMine')).toBe(false);
    expect(canReadQuestionInScope(ownParentRow, null, 'systemOrMine')).toBe(false);
    expect(canReadQuestionInScope(otherParentRow, null, 'systemOrMine')).toBe(false);
  });
});
