import { describe, expect, it } from 'vitest';
import { hash2, mulberry32 } from './random';

describe('random', () => {
  it('mulberry32 is deterministic per seed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect([a(), a()]).toEqual([b(), b()]);
  });

  it('mulberry32 returns values in [0, 1)', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 50; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('hash2 is stable, unsigned and order-sensitive', () => {
    expect(hash2(3, -4)).toBe(hash2(3, -4));
    expect(hash2(3, -4)).toBeGreaterThanOrEqual(0);
    expect(hash2(3, -4)).not.toBe(hash2(-4, 3));
  });
});
