export type WatcherPhase = 'idle' | 'fadeIn' | 'hold' | 'fadeOut';

export type Watcher = {
  phase: WatcherPhase;
  alpha: number;
  x: number;
  z: number;
  t: number;
  hold: number;
  next: number;
};

export type Spot = {
  x: number;
  z: number;
  r: number;
  onScreen: boolean;
};

const FADE_IN_DUR = 0.5;
const FADE_OUT_DUR = 0.3;
const BLINK_DUR = 0.12;

export function createWatcher(rng: () => number): Watcher {
  void rng;
  return {
    phase: 'idle',
    alpha: 0,
    x: 0,
    z: 0,
    t: 0,
    hold: 0,
    next: 4,
  };
}

export function stepWatcher(
  w: Watcher,
  dt: number,
  player: { x: number; z: number },
  reach: number,
  spots: readonly Spot[],
  rng: () => number,
): Watcher {
  const next = w.next - dt;

  if (w.phase === 'idle') {
    if (next > 0) {
      return { ...w, next };
    }

    const minD = 1.05 * reach;
    const maxD = 1.9 * reach;
    const cands = spots.filter((s) => {
      if (!s.onScreen || s.z <= player.z) return false;
      const d = Math.hypot(s.x - player.x, s.z - player.z);
      return d >= minD && d <= maxD;
    });

    if (cands.length === 0) {
      return {
        ...w,
        phase: 'idle',
        alpha: 0,
        next: 7 + rng() * 8,
      };
    }

    const spot = cands[Math.floor(rng() * cands.length)];
    const side = rng() < 0.5 ? -1 : 1;
    const hold = 2 + rng() * 1.5;
    return {
      phase: 'fadeIn',
      alpha: 0,
      x: spot.x + side * (spot.r + 0.25),
      z: spot.z + 0.05,
      t: 0,
      hold,
      next: 7 + rng() * 8,
    };
  }

  if (
    (w.phase === 'fadeIn' || w.phase === 'hold') &&
    Math.hypot(w.x - player.x, w.z - player.z) < 0.85 * reach
  ) {
    const alpha = Math.max(0, w.alpha - dt / FADE_OUT_DUR);
    return {
      ...w,
      phase: alpha <= 0 ? 'idle' : 'fadeOut',
      alpha,
      t: alpha <= 0 ? 0 : w.t,
      next,
    };
  }

  if (w.phase === 'fadeIn') {
    const alpha = w.alpha + dt / FADE_IN_DUR;
    if (alpha >= 1) {
      return { ...w, phase: 'hold', alpha: 1, t: 0, next };
    }
    return { ...w, alpha, next };
  }

  if (w.phase === 'hold') {
    const t = w.t + dt;
    if (t >= w.hold) {
      return { ...w, phase: 'fadeOut', t, next };
    }
    return { ...w, t, next };
  }

  // fadeOut
  const alpha = w.alpha - dt / FADE_OUT_DUR;
  if (alpha <= 0) {
    return { ...w, phase: 'idle', alpha: 0, t: 0, next };
  }
  return { ...w, alpha, next };
}

export function isBlinking(w: Watcher): boolean {
  if (w.phase !== 'hold') return false;
  const start = w.hold * 0.55;
  return w.t >= start && w.t < start + BLINK_DUR;
}
