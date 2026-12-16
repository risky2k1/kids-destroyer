import { describe, expect, it } from 'vitest';
import {
  HUSH_END,
  HUSH_RAMP_DURATION,
  HUSH_START,
  ORNAMENT_FALL_DURATION,
  REPLAY_FADE_DURATION,
  STAR_BURST_END,
  STAR_BURST_START,
  STAR_FALL_END,
  STAR_FALL_START,
  STAR_SWAY_MAX_RAD,
  TIER_COUNT,
  TRUNK_END,
  TRUNK_START,
  createTimeline,
  effectiveSnowDensity,
  hushFactors,
  ornamentFallProgress,
  ornamentLandTime,
  starBurstProgress,
  starFallProgress,
  starSwayAngle,
  stepTimeline,
  tierDone,
  tierProgress,
  tierStart,
  timelineDefines,
  triggerReplay,
  trunkProgress,
} from './timeline';

describe('xmas-tree 15-second timeline', () => {
  it('grows trunk first, then 6 foliage tiers strictly bottom-to-top ending near 8.80s', () => {
    expect(TRUNK_START).toBeCloseTo(0.8, 5);
    expect(TRUNK_END).toBeCloseTo(2.6, 5);
    expect(trunkProgress(0.79)).toBe(0);
    expect(trunkProgress(2.6)).toBe(1);

    expect(TIER_COUNT).toBe(6);
    expect(tierStart(0)).toBeGreaterThanOrEqual(TRUNK_END);
    for (let k = 0; k < TIER_COUNT; k++) {
      expect(tierProgress(tierStart(k) - 0.01, k)).toBe(0);
      expect(tierProgress(tierDone(k), k)).toBe(1);
      if (k > 0) {
        expect(tierStart(k)).toBeGreaterThan(tierStart(k - 1));
        expect(tierDone(k)).toBeGreaterThan(tierDone(k - 1));
      }
    }
    expect(tierDone(5)).toBeCloseTo(8.8, 5);
  });

  it('schedules every ornament to land strictly after its tier finishes and by HUSH_START', () => {
    for (let k = 0; k < TIER_COUNT; k++) {
      for (const delay of [0, 0.25, 0.5, 0.75, 1]) {
        const land = ornamentLandTime(k, delay);
        expect(land).toBeGreaterThanOrEqual(tierDone(k) + 0.1 - 1e-6);
        expect(land).toBeLessThanOrEqual(HUSH_START + 1e-6);
        expect(ornamentFallProgress(land - ORNAMENT_FALL_DURATION - 0.01, land)).toBe(0);
        expect(ornamentFallProgress(land, land)).toBe(1);
      }
    }
  });

  it('dims tree and thins snow across the 1-second hush (10.60s-11.60s) and restores on star burst', () => {
    expect(HUSH_START).toBeCloseTo(10.6, 5);
    expect(HUSH_END).toBeCloseTo(11.6, 5);
    expect(HUSH_END - HUSH_START).toBeCloseTo(1.0, 5);
    expect(HUSH_RAMP_DURATION).toBeCloseTo(0.4, 5);

    expect(hushFactors(10.5)).toEqual({ treeDim: 1, snowDensity: 1 });

    for (const t of [11.0, 11.3, 11.6, 12.8, 13.7]) {
      const { treeDim, snowDensity } = hushFactors(t);
      expect(snowDensity).toBeLessThan(0.4);
      expect(treeDim).toBeLessThan(0.7);
    }

    const done = hushFactors(15.0);
    expect(done.treeDim).toBeCloseTo(1, 5);
    expect(done.snowDensity).toBeCloseTo(1, 5);
  });

  it('drops Vietnamese starCore from 11.60s-13.80s then bursts starRays from 13.80s-15.00s', () => {
    expect(STAR_FALL_START).toBeCloseTo(11.6, 5);
    expect(STAR_FALL_END).toBeCloseTo(13.8, 5);
    expect(STAR_BURST_START).toBeCloseTo(13.8, 5);
    expect(STAR_BURST_END).toBeCloseTo(15.0, 5);

    expect(starFallProgress(11.59)).toBe(0);
    expect(starFallProgress(12.7)).toBeGreaterThan(0.3);
    expect(starFallProgress(12.7)).toBeLessThan(0.7);
    expect(starFallProgress(13.8)).toBe(1);

    expect(starBurstProgress(13.79)).toBe(0);
    expect(starBurstProgress(14.4)).toBeGreaterThan(0.3);
    expect(starBurstProgress(15.0)).toBe(1);
  });

  it('sways star gently within ±20 deg starting from 0 rad at star burst', () => {
    expect(starSwayAngle(0, false)).toBe(0);
    expect(starSwayAngle(STAR_BURST_START, false)).toBe(0);
    for (let t = STAR_BURST_START; t <= 60; t += 0.37) {
      const angle = starSwayAngle(t, false);
      expect(Math.abs(angle)).toBeLessThanOrEqual(STAR_SWAY_MAX_RAD + 1e-6);
      expect(Math.abs(angle)).toBeLessThanOrEqual(0.36);
    }
    expect(starSwayAngle(22.5, true)).toBe(0);
  });

  it('smoothly fades tree/star and smoothly restores snowDensity when replaying during hush', () => {
    let state = createTimeline();
    state = stepTimeline(state, 11.3);
    const hushSnow = effectiveSnowDensity(state);
    expect(hushSnow).toBeLessThan(0.4);

    state = triggerReplay(state);
    expect(state.phase).toBe('replaying');
    expect(state.replayFade).toBe(1);

    // Mid-replay: replayFade is smoothly dropping, snowDensity is smoothly rising toward 1
    state = stepTimeline(state, REPLAY_FADE_DURATION * 0.5);
    expect(state.phase).toBe('replaying');
    expect(state.replayFade).toBeGreaterThan(0.2);
    expect(state.replayFade).toBeLessThan(0.8);
    const midSnow = effectiveSnowDensity(state);
    expect(midSnow).toBeGreaterThan(hushSnow);
    expect(midSnow).toBeLessThan(1);

    // Pressing replay again while replaying does not snap or reset
    const again = triggerReplay(state);
    expect(again).toEqual(state);

    // Finish replay fade -> returns cleanly to playing at elapsed = 0 with snowDensity = 1
    state = stepTimeline(state, REPLAY_FADE_DURATION * 0.6);
    expect(state.phase).toBe('playing');
    expect(state.elapsed).toBe(0);
    expect(state.replayFade).toBe(1);
    expect(effectiveSnowDensity(state)).toBeCloseTo(1, 5);
  });

  it('opens directly at static completed tree (t = 15s, idleTime = 0) when prefers-reduced-motion is on', () => {
    const state = createTimeline({ reducedMotion: true });
    expect(state.phase).toBe('static');
    expect(state.elapsed).toBeCloseTo(STAR_BURST_END, 5);
    expect(state.idleTime).toBe(0);
    expect(stepTimeline(state, 5)).toEqual(state);
    expect(triggerReplay(state)).toEqual(state);
  });

  it('emits valid GLSL #define float constants via timelineDefines()', () => {
    const lines = timelineDefines().trim().split('\n');
    expect(lines.length).toBeGreaterThanOrEqual(14);
    for (const line of lines) {
      expect(line).toMatch(/^#define TL_[A-Z0-9_]+ -?\d+\.\d+$/);
    }
  });
});
