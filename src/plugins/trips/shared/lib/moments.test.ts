import { describe, expect, it } from 'vitest';
import { orderMoments } from './moments';

describe('orderMoments', () => {
  it('orderMoments sorts by clock and keeps form order when times match', () => {
    const rows = [
      { at: '10:00', label: 'first' },
      { at: '09:00', label: 'early' },
      { at: '10:00', label: 'second' },
    ];
    expect(orderMoments(rows).map((r) => r.label)).toEqual(['early', 'first', 'second']);
  });
});
