import { describe, expect, it } from 'vitest';
import {
  createWatcher,
  isBlinking,
  stepWatcher,
  type Watcher,
} from './watcher';

const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length];
};

describe('watcher', () => {
  it('starts idle with next = 4', () => {
    const w = createWatcher(seq(0));
    expect(w.phase).toBe('idle');
    expect(w.next).toBe(4);
    expect(w.alpha).toBe(0);
  });

  it('only appears ahead of the player, in range and on screen', () => {
    const spots = [
      { x: 0, z: -6, r: 0.4, onScreen: true },
      { x: 0, z: 20, r: 0.4, onScreen: true },
      { x: 6, z: 0.1, r: 0.4, onScreen: false },
    ];
    const w = stepWatcher(
      { ...createWatcher(seq(0)), next: 0 },
      0.016,
      { x: 0, z: 0 },
      4,
      spots,
      seq(0),
    );
    expect(w.phase).toBe('idle');
  });

  it('appears beside a valid tree and fades in', () => {
    const w = stepWatcher(
      { ...createWatcher(seq(0)), next: 0 },
      0.016,
      { x: 0, z: 0 },
      4,
      [{ x: 0, z: 6, r: 0.4, onScreen: true }],
      seq(0),
    );
    expect(w.phase).toBe('fadeIn');
    expect(Math.abs(w.x)).toBeCloseTo(0.65);
    expect(w.z).toBeCloseTo(6.05);
  });

  it('fades out from its current alpha when approached mid fade-in', () => {
    const w0: Watcher = {
      phase: 'fadeIn',
      alpha: 0.3,
      x: 0,
      z: 3,
      t: 0,
      hold: 2,
      next: 9,
    };
    const w = stepWatcher(w0, 0.016, { x: 0, z: 0 }, 4, [], seq(0));
    expect(w.phase).toBe('fadeOut');
    expect(w.alpha).toBeLessThanOrEqual(0.3);
  });

  it('skips the turn when no tree fits', () => {
    const w = stepWatcher(
      { ...createWatcher(seq(0)), next: 0 },
      0.016,
      { x: 0, z: 0 },
      4,
      [],
      seq(0.5),
    );
    expect(w.phase).toBe('idle');
    expect(w.next).toBeGreaterThanOrEqual(7);
  });

  it('cycles fadeIn -> hold (with blink) -> fadeOut -> idle', () => {
    let w: Watcher = {
      phase: 'fadeIn',
      alpha: 0,
      x: 0,
      z: 6,
      t: 0,
      hold: 2,
      next: 10,
    };
    w = stepWatcher(w, 0.5, { x: 0, z: 0 }, 4, [], seq(0));
    expect(w.phase).toBe('hold');
    expect(w.alpha).toBe(1);
    expect(isBlinking(w)).toBe(false);

    w = stepWatcher(w, 1.15, { x: 0, z: 0 }, 4, [], seq(0));
    expect(w.phase).toBe('hold');
    expect(isBlinking(w)).toBe(true);

    w = stepWatcher(w, 0.15, { x: 0, z: 0 }, 4, [], seq(0));
    expect(isBlinking(w)).toBe(false);

    w = stepWatcher(w, 1.0, { x: 0, z: 0 }, 4, [], seq(0));
    expect(w.phase).toBe('fadeOut');

    w = stepWatcher(w, 0.3, { x: 0, z: 0 }, 4, [], seq(0));
    expect(w.phase).toBe('idle');
    expect(w.alpha).toBe(0);
  });
});
