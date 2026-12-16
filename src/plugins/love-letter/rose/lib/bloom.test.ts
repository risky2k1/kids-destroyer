import { describe, expect, it } from 'vitest';
import {
  AUTO_BLOOM_DELAY,
  BLOOM_DURATION,
  DISPERSE_DURATION,
  FORM_DURATION,
  INTRO_HOLD,
  LAYER_STAGGER,
  createTimeline,
  easeInOut,
  particleOpen,
  stepForm,
  stepOpen,
  stepTimeline,
  toggleBloom,
  triggerReplay,
  type TimelineState,
} from './bloom';

function advance(state: TimelineState, totalSeconds: number, dt = 0.05): TimelineState {
  let curr = state;
  const steps = Math.ceil(totalSeconds / dt);
  for (let i = 0; i < steps; i++) {
    curr = stepTimeline(curr, Math.min(dt, totalSeconds - i * dt));
  }
  return curr;
}

describe('bloom timeline', () => {
  it('exposes expected timing constants', () => {
    expect(BLOOM_DURATION).toBe(6);
    expect(AUTO_BLOOM_DELAY).toBe(1.5);
    expect(FORM_DURATION).toBe(5.5);
    expect(INTRO_HOLD).toBe(0.6);
    expect(DISPERSE_DURATION).toBe(1.5);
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

  it('stepForm moves toward the target and clamps', () => {
    expect(stepForm(0, 1, FORM_DURATION / 2)).toBeCloseTo(0.5);
    expect(stepForm(0.8, 1, 10)).toBe(1);
    expect(stepForm(0.2, 0, 10)).toBe(0);
  });

  it('easeInOut uses smootherstep, fixes the ends, and is monotonic', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
    // Quintic smootherstep at 0.25 is 0.103515625 (distinct from cubic smoothstep 0.15625)
    expect(easeInOut(0.25)).toBeCloseTo(0.103515625, 6);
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

  it('createTimeline initializes default and reduced-motion states', () => {
    expect(createTimeline()).toEqual({
      phase: 'intro',
      form: 0,
      open: 0,
      timer: 0,
      wantOpen: 0,
      auto: true,
    });
    expect(createTimeline({ reducedMotion: true })).toEqual({
      phase: 'idle',
      form: 1,
      open: 1,
      timer: 0,
      wantOpen: 1,
      auto: false,
    });
  });

  it('auto-plays intro -> forming -> budHold -> bloom and flips wantOpen when entering bloom', () => {
    let s = createTimeline();
    expect(s.wantOpen).toBe(0);

    s = advance(s, INTRO_HOLD + 0.05);
    expect(s.phase).toBe('forming');
    expect(s.wantOpen).toBe(0);

    s = advance(s, FORM_DURATION);
    expect(s.phase).toBe('budHold');
    expect(s.form).toBe(1);
    expect(s.open).toBe(0);
    expect(s.wantOpen).toBe(0);

    s = advance(s, AUTO_BLOOM_DELAY + 0.05);
    expect(s.phase).toBe('bloom');
    expect(s.wantOpen).toBe(1);
    expect(s.open).toBeGreaterThan(0);

    s = advance(s, BLOOM_DURATION);
    expect(s.form).toBe(1);
    expect(s.open).toBe(1);
    expect(s.wantOpen).toBe(1);
  });

  it('clicking Nở during forming queues bloom and skips budHold', () => {
    let s = advance(createTimeline(), INTRO_HOLD + 1.0);
    expect(s.phase).toBe('forming');
    expect(s.wantOpen).toBe(0);

    s = toggleBloom(s);
    expect(s.phase).toBe('forming');
    expect(s.wantOpen).toBe(1);

    s = advance(s, FORM_DURATION);
    expect(s.phase).toBe('bloom');
    expect(s.form).toBe(1);
    expect(s.open).toBeGreaterThan(0);
  });

  it('clicking Khép during forming stops at idle bud', () => {
    let s = advance(createTimeline(), INTRO_HOLD + 1.0);
    s = toggleBloom(s); // Nở -> wantOpen=1
    s = toggleBloom(s); // Khép -> wantOpen=0, auto=false
    expect(s.wantOpen).toBe(0);
    expect(s.auto).toBe(false);

    s = advance(s, FORM_DURATION + AUTO_BLOOM_DELAY + 1.0);
    expect(s.phase).toBe('idle');
    expect(s.form).toBe(1);
    expect(s.open).toBe(0);
    expect(s.wantOpen).toBe(0);
  });

  it('clicking Khép then Tụ lại disperses smoothly and auto-reforms into bloom', () => {
    let s = advance(
      createTimeline(),
      INTRO_HOLD + FORM_DURATION + AUTO_BLOOM_DELAY + BLOOM_DURATION,
    );
    s = toggleBloom(s); // Khép -> wantOpen=0, auto=false
    expect(s.auto).toBe(false);

    s = triggerReplay(s);
    expect(s.phase).toBe('dispersing');
    expect(s.wantOpen).toBe(0);
    expect(s.auto).toBe(true);

    s = advance(s, DISPERSE_DURATION + 0.05);
    expect(s.phase).toBe('intro');
    expect(s.form).toBe(0);
    expect(s.open).toBe(0);

    s = advance(s, INTRO_HOLD + FORM_DURATION + AUTO_BLOOM_DELAY + BLOOM_DURATION + 0.2);
    expect(s.form).toBe(1);
    expect(s.open).toBe(1);
    expect(s.wantOpen).toBe(1);
  });

  it('canceling dispersing mid-way smoothly decays open in forming with no jump', () => {
    let s = advance(
      createTimeline(),
      INTRO_HOLD + FORM_DURATION + AUTO_BLOOM_DELAY + BLOOM_DURATION,
    );
    s = triggerReplay(s);
    // Disperse 40% of the way -> open ≈ 0.6, form ≈ 0.6
    s = advance(s, DISPERSE_DURATION * 0.4);
    expect(s.phase).toBe('dispersing');
    expect(s.open).toBeCloseTo(0.6, 1);

    const openBeforeCancel = s.open;
    s = toggleBloom(s); // cancel disperse with Nở -> enters forming with wantOpen=1
    expect(s.phase).toBe('forming');
    expect(s.open).toBe(openBeforeCancel);

    const dt = 0.05;
    let prev = s;
    for (let i = 0; i < 30; i++) {
      const next = stepTimeline(prev, dt);
      expect(Math.abs(next.open - prev.open)).toBeLessThanOrEqual(dt / DISPERSE_DURATION + 1e-6);
      prev = next;
    }
    expect(prev.open).toBe(0);
  });

  it('reduced motion toggleBloom snaps open directly between 0 and 1', () => {
    let s = createTimeline({ reducedMotion: true });
    expect(s.open).toBe(1);

    s = toggleBloom(s, { reducedMotion: true });
    expect(s.open).toBe(0);
    expect(s.wantOpen).toBe(0);

    s = toggleBloom(s, { reducedMotion: true });
    expect(s.open).toBe(1);
    expect(s.wantOpen).toBe(1);
  });
});
