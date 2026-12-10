import { describe, expect, it } from 'vitest';
import { highlightsInput, spotInput, tripFormValues, tripInput } from './schema';

const id = '123e4567-e89b-42d3-a456-426614174000';

describe('schema', () => {
  it('spotInput requires a province', () => {
    const r = spotInput.safeParse({
      name: 'A',
      lat: 1,
      lng: 2,
      provinceCode: '',
      mapsUrl: '',
      note: '',
    });
    expect(r.success).toBe(false);
    expect(!r.success && r.error.issues[0].message).toBe('Chọn tỉnh cho điểm này');
  });
  it('tripInput parses stops JSON and coerces days', () => {
    const fd = new FormData();
    fd.set('title', 'Tây Bắc');
    fd.set('status', 'planned');
    fd.set('days', '3');
    fd.set('startDate', '');
    fd.set('stops', JSON.stringify([{ spotId: id, activity: '' }]));
    const r = tripInput.parse(tripFormValues(fd));
    expect(r.days).toBe(3);
    expect(r.startDate).toBeNull();
    expect(r.companions).toBeNull();
    expect(r.stops).toEqual([{ spotId: id, activity: null }]);
  });
  it('tripInput rejects bad date and days', () => {
    const base = { title: 't', status: 'done', stops: '[]' };
    expect(tripInput.safeParse({ ...base, days: '31' }).success).toBe(false);
    expect(tripInput.safeParse({ ...base, days: '2', startDate: '10/12/2026' }).success).toBe(
      false,
    );
  });
  it('highlightsInput caps length', () => {
    expect(highlightsInput.safeParse({ code: '01', highlights: 'x'.repeat(1001) }).success).toBe(
      false,
    );
    expect(highlightsInput.parse({ code: '01', highlights: ' ' }).highlights).toBeNull();
  });
});
