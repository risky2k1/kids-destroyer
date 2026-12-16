// keep in sync with shaders/word.ts

export const BLOOM_DURATION = 6;
export const AUTO_BLOOM_DELAY = 1.5;
export const FORM_DURATION = 5.5;
export const INTRO_HOLD = 0.6;
export const DISPERSE_DURATION = 1.5;
export const LAYER_STAGGER = 0.28;
export const DELAY_STAGGER = 0.12;

export type TimelinePhase = 'intro' | 'forming' | 'budHold' | 'bloom' | 'idle' | 'dispersing';

export interface TimelineState {
  phase: TimelinePhase;
  form: number;
  open: number;
  timer: number;
  wantOpen: 0 | 1;
  auto: boolean;
}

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

export function stepForm(
  current: number,
  target: 0 | 1,
  dt: number,
  duration = FORM_DURATION,
): number {
  if (dt <= 0 || current === target) return clamp(current, 0, 1);
  const delta = dt / duration;
  if (target > current) {
    return Math.min(target, current + delta);
  }
  return Math.max(target, current - delta);
}

export function easeInOut(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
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

export function createTimeline(opts?: { reducedMotion?: boolean }): TimelineState {
  if (opts?.reducedMotion) {
    return {
      phase: 'idle',
      form: 1,
      open: 1,
      timer: 0,
      wantOpen: 1,
      auto: false,
    };
  }
  return {
    phase: 'intro',
    form: 0,
    open: 0,
    timer: 0,
    wantOpen: 0,
    auto: true,
  };
}

export function stepTimeline(state: TimelineState, dt: number): TimelineState {
  if (dt <= 0) return state;

  switch (state.phase) {
    case 'intro': {
      const timer = state.timer + dt;
      if (timer >= INTRO_HOLD) {
        return { ...state, phase: 'forming', timer: 0 };
      }
      return { ...state, timer };
    }
    case 'forming': {
      const form = stepForm(state.form, 1, dt, FORM_DURATION);
      const open = state.open > 0 ? Math.max(0, state.open - dt / DISPERSE_DURATION) : 0;
      if (form >= 1) {
        if (state.wantOpen === 1) {
          return { ...state, phase: 'bloom', form: 1, open, timer: 0 };
        }
        if (state.auto) {
          return { ...state, phase: 'budHold', form: 1, open, timer: 0 };
        }
        return { ...state, phase: 'idle', form: 1, open, timer: 0 };
      }
      return { ...state, form, open };
    }
    case 'budHold': {
      const open = state.open > 0 ? Math.max(0, state.open - dt / DISPERSE_DURATION) : 0;
      const timer = state.timer + dt;
      if (timer >= AUTO_BLOOM_DELAY) {
        return { ...state, phase: 'bloom', open, timer: 0, wantOpen: 1 };
      }
      return { ...state, open, timer };
    }
    case 'bloom':
    case 'idle': {
      const open = stepOpen(state.open, state.wantOpen, dt);
      return { ...state, form: 1, open };
    }
    case 'dispersing': {
      const form = Math.max(0, state.form - dt / DISPERSE_DURATION);
      const open = Math.max(0, state.open - dt / DISPERSE_DURATION);
      if (form <= 0 && open <= 0) {
        return {
          phase: 'intro',
          form: 0,
          open: 0,
          timer: 0,
          wantOpen: 0,
          auto: true,
        };
      }
      return { ...state, form, open };
    }
  }
}

export function toggleBloom(
  state: TimelineState,
  opts?: { reducedMotion?: boolean },
): TimelineState {
  const nextWant: 0 | 1 = state.wantOpen === 1 ? 0 : 1;
  const nextAuto = nextWant === 0 ? false : state.auto;

  if (opts?.reducedMotion) {
    return {
      phase: 'idle',
      form: 1,
      open: nextWant,
      timer: 0,
      wantOpen: nextWant,
      auto: false,
    };
  }

  switch (state.phase) {
    case 'intro':
      return { ...state, phase: 'forming', timer: 0, wantOpen: nextWant, auto: nextAuto };
    case 'forming':
      return { ...state, wantOpen: nextWant, auto: nextAuto };
    case 'budHold':
      return {
        ...state,
        phase: nextWant === 1 ? 'bloom' : 'idle',
        timer: 0,
        wantOpen: nextWant,
        auto: nextAuto,
      };
    case 'bloom':
    case 'idle':
      return {
        ...state,
        phase: nextWant === 1 ? 'bloom' : 'idle',
        wantOpen: nextWant,
        auto: nextAuto,
      };
    case 'dispersing':
      return {
        ...state,
        phase: 'forming',
        timer: 0,
        wantOpen: nextWant,
        auto: nextAuto,
      };
  }
}

export function triggerReplay(state: TimelineState): TimelineState {
  if (state.phase === 'intro') {
    return {
      phase: 'intro',
      form: 0,
      open: 0,
      timer: 0,
      wantOpen: 0,
      auto: true,
    };
  }
  return {
    ...state,
    phase: 'dispersing',
    timer: 0,
    wantOpen: 0,
    auto: true,
  };
}
