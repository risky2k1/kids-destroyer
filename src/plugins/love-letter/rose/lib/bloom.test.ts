import { describe, expect, it } from 'vitest';
import {
  AUTO_BLOOM_DELAY,
  BLOOM_DURATION,
  LAYER_STAGGER,
  easeInOut,
  particleOpen,
  stepOpen,
} from './bloom';

describe('bloom timeline', () => {
  it('exposes expected timing constants', () => {
    expect(BLOOM_DURATION).toBe(6);
    expect(AUTO_BLOOM_DELAY).toBe(1.5);
    expect(LAYER_STAGGER).toBeGreaterThan(0);
    expect(LAYER_STAGGER).toBeLessThan(1);
  });

  it('stepOpen moves toward the target and clamps', () => {
    expect(stepOpen(0, 1, BLOOM_DURATION / 2)).toBeCloseTo(0.5);
    expect(stepOpen(0.9, 1, 10)).toBe(1);
    expect(stepOpen(0.1, 0, 10)).toBe(0);
  });

  it('stepOpen reverses mid-animation without a jump', () => {
    expect(stepOpen(0.4, 0, 0.1)).toBeCloseTo(0.4 - 0.1 / BLOOM_DURATION);
    expect(stepOpen(0.4, 1, 0.1)).toBeCloseTo(0.4 + 0.1 / BLOOM_DURATION);
  });

  it('easeInOut fixes the ends and is monotonic', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    let prev = easeInOut(0);
    for (let i = 1; i <= 20; i++) {
      const curr = easeInOut(i / 20);
      expect(curr).toBeGreaterThanOrEqual(prev);
      prev = curr;
    }
  });

  it('particleOpen is exactly 0 and 1 at the ends for all layers and delays', () => {
    for (let layer = 0; layer < 5; layer++) {
      for (const delay of [0, 0.25, 0.5, 0.75, 1]) {
        expect(particleOpen(0, layer, delay, 5)).toBe(0);
        expect(particleOpen(1, layer, delay, 5)).toBe(1);
      }
    }
  });

  it('particleOpen is monotonic in globalOpen', () => {
    for (let layer = 0; layer < 5; layer++) {
      for (const delay of [0, 0.5, 1]) {
        let prev = particleOpen(0, layer, delay, 5);
        for (let i = 1; i <= 40; i++) {
          const curr = particleOpen(i / 40, layer, delay, 5);
          expect(curr).toBeGreaterThanOrEqual(prev);
          prev = curr;
        }
      }
    }
  });

  it('outer layers open no later than inner layers', () => {
    expect(particleOpen(0.5, 4, 0, 5)).toBeGreaterThanOrEqual(particleOpen(0.5, 0, 0, 5));
    expect(particleOpen(0.4, 4, 0.2, 5)).toBeGreaterThan(particleOpen(0.4, 0, 0.2, 5));
  });
});
