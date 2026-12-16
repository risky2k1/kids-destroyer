// keep in sync with shaders/word.ts

export const BLOOM_DURATION = 6;
export const AUTO_BLOOM_DELAY = 1.5;
export const LAYER_STAGGER = 0.28;
export const DELAY_STAGGER = 0.12;

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

export function stepOpen(current: number, target: 0 | 1, dt: number): number {
  if (dt <= 0 || current === target) return clamp(current, 0, 1);
  const delta = dt / BLOOM_DURATION;
  if (target > current) {
    return Math.min(target, current + delta);
  }
  return Math.max(target, current - delta);
}

export function easeInOut(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function particleOpen(
  globalOpen: number,
  layer: number,
  delay: number,
  layerCount: number,
): number {
  const denom = Math.max(layerCount - 1, 1);
  const innerness = 1 - clamp(layer / denom, 0, 1);
  const offset = innerness * LAYER_STAGGER + clamp(delay, 0, 1) * DELAY_STAGGER;
  const span = 1 - LAYER_STAGGER - DELAY_STAGGER;
  return easeInOut((globalOpen - offset) / span);
}
