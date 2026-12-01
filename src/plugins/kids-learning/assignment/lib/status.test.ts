import { describe, expect, it } from 'vitest';
import { isOverdue, STATUS_LABELS, statusTone } from './status';

describe('assignment status helpers', () => {
  it('exposes Vietnamese labels for each assignment status', () => {
    expect(STATUS_LABELS).toEqual({
      assigned: 'Chưa làm',
      submitted: 'Chờ chấm',
      reviewed: 'Đã xong',
    });
  });

  it('maps each status to its semantic badge tone', () => {
    expect(statusTone('assigned')).toBe('warning');
    expect(statusTone('submitted')).toBe('info');
    expect(statusTone('reviewed')).toBe('success');
  });

  it('flags overdue only when assigned and due time is before now', () => {
    const now = Date.UTC(2026, 11, 1, 12, 0, 0);
    const past = new Date(now - 60_000).toISOString();
    const future = new Date(now + 60_000).toISOString();

    expect(isOverdue(past, 'assigned', now)).toBe(true);
    expect(isOverdue(past, 'submitted', now)).toBe(false);
    expect(isOverdue(past, 'reviewed', now)).toBe(false);
    expect(isOverdue(null, 'assigned', now)).toBe(false);
    expect(isOverdue(future, 'assigned', now)).toBe(false);
  });
});
