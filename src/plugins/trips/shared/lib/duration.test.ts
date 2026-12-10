import { describe, expect, it } from 'vitest';
import { DURATION_PRESETS, daysLabel } from './duration';

const preset = (k: string) => DURATION_PRESETS.find((p) => p.key === k)!;

describe('duration', () => {
  it('labels days', () => {
    expect(daysLabel(1)).toBe('Trong ngày');
    expect(daysLabel(3)).toBe('3N2Đ');
  });
  it('matches presets', () => {
    expect(preset('5+').match(5)).toBe(true);
    expect(preset('5+').match(9)).toBe(true);
    expect(preset('5+').match(4)).toBe(false);
    expect(preset('2').match(2)).toBe(true);
    expect(preset('2').match(3)).toBe(false);
    expect(preset('2').match(1)).toBe(false);
  });
});
