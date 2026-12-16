// keep in sync with shaders/word.ts

import { easeInOut } from '@/plugins/love-letter/shared';

export const TIER_COUNT = 6;
export const TRUNK_START = 0.8;
export const TRUNK_END = 2.6;
export const TIER_BASE_START = 2.6;
export const TIER_STEP = 0.94;
export const TIER_DURATION = 1.5;
export const ORNAMENT_FALL_DURATION = 1.6;
export const ORNAMENT_MIN_POST_TIER_DELAY = 0.1;
export const ORNAMENT_MAX_POST_TIER_SPREAD = 1.7;

export const HUSH_START = 10.6;
export const HUSH_RAMP_DURATION = 0.4;
export const HUSH_END = 11.6;
export const HUSH_TREE_DIM = 0.56;
export const HUSH_SNOW_DENSITY = 0.25;

export const STAR_FALL_START = 11.6;
export const STAR_FALL_END = 13.8;
export const STAR_BURST_START = 13.8;
export const STAR_BURST_END = 15.0;

export const STAR_SWAY_MAX_RAD = 0.35; // ~20 deg
export const STAR_SWAY_FREQ = 0.65;

export const REPLAY_FADE_DURATION = 0.6;

export type TreeTimelinePhase = 'playing' | 'replaying' | 'static';

export interface TreeTimelineState {
  phase: TreeTimelinePhase;
  elapsed: number;
  idleTime: number;
  replayFade: number;
  replaySnowStart: number;
  replayProgress: number;
}

const TIMELINE_CONSTANTS: Record<string, number> = {
  TRUNK_START,
  TRUNK_END,
  TIER_BASE_START,
  TIER_STEP,
  TIER_DURATION,
  ORNAMENT_FALL_DURATION,
  HUSH_START,
  HUSH_RAMP_DURATION,
  HUSH_END,
  HUSH_TREE_DIM,
  HUSH_SNOW_DENSITY,
  STAR_FALL_START,
  STAR_FALL_END,
  STAR_BURST_START,
  STAR_BURST_END,
  STAR_SWAY_MAX_RAD,
  STAR_SWAY_FREQ,
};

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function tierStart(tier: number): number {
  return TIER_BASE_START + tier * TIER_STEP;
}

export function tierDone(tier: number): number {
  return tierStart(tier) + TIER_DURATION;
}

export function trunkProgress(elapsed: number): number {
  if (elapsed <= TRUNK_START) return 0;
  if (elapsed >= TRUNK_END) return 1;
  return easeInOut((elapsed - TRUNK_START) / (TRUNK_END - TRUNK_START));
}

export function tierProgress(elapsed: number, tier: number): number {
  const start = tierStart(tier);
  if (elapsed <= start) return 0;
  if (elapsed >= tierDone(tier)) return 1;
  return easeInOut((elapsed - start) / TIER_DURATION);
}

export function ornamentLandTime(tier: number, delay: number): number {
  const d = clamp(delay, 0, 1);
  return tierDone(tier) + ORNAMENT_MIN_POST_TIER_DELAY + d * ORNAMENT_MAX_POST_TIER_SPREAD;
}

export function ornamentFallProgress(elapsed: number, landTime: number): number {
  if (elapsed >= landTime) return 1;
  const start = landTime - ORNAMENT_FALL_DURATION;
  if (elapsed <= start) return 0;
  return clamp((elapsed - start) / ORNAMENT_FALL_DURATION, 0, 1);
}

export function hushFactors(elapsed: number): { treeDim: number; snowDensity: number } {
  const down = easeInOut((elapsed - HUSH_START) / HUSH_RAMP_DURATION);
  const up = easeInOut((elapsed - STAR_BURST_START) / (STAR_BURST_END - STAR_BURST_START));
  const hushAmt = clamp(down - up, 0, 1);
  return {
    treeDim: mix(1, HUSH_TREE_DIM, hushAmt),
    snowDensity: mix(1, HUSH_SNOW_DENSITY, hushAmt),
  };
}

export function starFallProgress(elapsed: number): number {
  return easeInOut((elapsed - STAR_FALL_START) / (STAR_FALL_END - STAR_FALL_START));
}

export function starBurstProgress(elapsed: number): number {
  return easeInOut((elapsed - STAR_BURST_START) / (STAR_BURST_END - STAR_BURST_START));
}

export function starSwayAngle(elapsed: number, reducedMotion = false): number {
  if (reducedMotion || elapsed <= STAR_BURST_START) return 0;
  return Math.sin((elapsed - STAR_BURST_START) * STAR_SWAY_FREQ) * STAR_SWAY_MAX_RAD;
}

export function createTimeline(opts?: { reducedMotion?: boolean }): TreeTimelineState {
  if (opts?.reducedMotion) {
    return {
      phase: 'static',
      elapsed: STAR_BURST_END,
      idleTime: 0,
      replayFade: 1,
      replaySnowStart: 1,
      replayProgress: 0,
    };
  }
  return {
    phase: 'playing',
    elapsed: 0,
    idleTime: 0,
    replayFade: 1,
    replaySnowStart: 1,
    replayProgress: 0,
  };
}

export function effectiveSnowDensity(state: TreeTimelineState): number {
  if (state.phase === 'replaying') {
    return mix(state.replaySnowStart, 1, easeInOut(state.replayProgress));
  }
  return hushFactors(state.elapsed).snowDensity;
}

export function stepTimeline(state: TreeTimelineState, dt: number): TreeTimelineState {
  if (dt <= 0 || state.phase === 'static') return state;

  const nextIdle = state.idleTime + dt;

  if (state.phase === 'replaying') {
    const nextProgress = state.replayProgress + dt / REPLAY_FADE_DURATION;
    if (nextProgress >= 1) {
      return {
        phase: 'playing',
        elapsed: 0,
        idleTime: nextIdle,
        replayFade: 1,
        replaySnowStart: 1,
        replayProgress: 0,
      };
    }
    return {
      ...state,
      idleTime: nextIdle,
      replayProgress: nextProgress,
      replayFade: 1 - easeInOut(nextProgress),
    };
  }

  return {
    ...state,
    elapsed: state.elapsed + dt,
    idleTime: nextIdle,
  };
}

export function triggerReplay(state: TreeTimelineState): TreeTimelineState {
  if (state.phase === 'static' || state.phase === 'replaying') return state;
  return {
    ...state,
    phase: 'replaying',
    replayFade: 1,
    replaySnowStart: hushFactors(state.elapsed).snowDensity,
    replayProgress: 0,
  };
}

export function timelineDefines(): string {
  return Object.entries(TIMELINE_CONSTANTS)
    .map(([key, value]) => {
      const formatted = Number.isInteger(value) ? `${value}.0` : `${value}`;
      return `#define TL_${key} ${formatted}`;
    })
    .join('\n')
    .concat('\n');
}
