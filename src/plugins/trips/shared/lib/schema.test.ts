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
  it('tripInput rejects a missing stops field but accepts an explicit empty list', () => {
    const fd = new FormData();
    fd.set('title', 'T');
    fd.set('status', 'planned');
    fd.set('days', '2');
    const r = tripInput.safeParse(tripFormValues(fd));
    expect(!r.success && r.error.issues[0].message).toBe(
      'Danh sách điểm chưa tải xong, hãy thử lại',
    );
    fd.set('stops', '[]');
    expect(tripInput.parse(tripFormValues(fd)).stops).toEqual([]);
  });
  it('tripInput caps a stop activity at the DB limit of 200', () => {
    const stops = (activity: string) => JSON.stringify([{ spotId: id, activity }]);
    const base = { title: 't', status: 'done', days: '1', companions: '', note: '', startDate: '' };
    expect(tripInput.safeParse({ ...base, stops: stops('x'.repeat(200)) }).success).toBe(true);
    const r = tripInput.safeParse({ ...base, stops: stops('x'.repeat(201)) });
    expect(!r.success && r.error.issues[0].message).toBe('Hoạt động tối đa 200 ký tự');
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
  it('spotInput rejects blank, non-numeric and out-of-range coordinates', () => {
    const base = { name: 'A', provinceCode: '01', mapsUrl: '', note: '' };
    const msg = 'Thiếu toạ độ, hãy dán link Google Maps hoặc bấm lên bản đồ';
    const bad = (lat: unknown, lng: unknown) => {
      const r = spotInput.safeParse({ ...base, lat, lng });
      return !r.success && r.error.issues[0].message;
    };
    expect(bad('', '103.77')).toBe(msg);
    expect(bad('22.35', 'abc')).toBe(msg);
    expect(bad('91', '103.77')).toBe(msg);
    expect(bad('22.35', '181')).toBe(msg);
  });
  it('spotInput coerces valid coordinate strings', () => {
    const r = spotInput.parse({
      name: 'A',
      provinceCode: '01',
      lat: '22.35',
      lng: '103.77',
      mapsUrl: '',
      note: '',
    });
    expect([r.lat, r.lng]).toEqual([22.35, 103.77]);
  });
});
