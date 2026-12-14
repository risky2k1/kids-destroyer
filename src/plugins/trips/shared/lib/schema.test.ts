import { describe, expect, it } from 'vitest';
import { highlightsInput, outingPlaceName, spotInput, tripFormValues, tripInput } from './schema';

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
    fd.set('kind', 'trip');
    fd.set('title', 'Tây Bắc');
    fd.set('status', 'planned');
    fd.set('days', '3');
    fd.set('startDate', '');
    fd.set('stops', JSON.stringify([{ spotId: id, activity: '' }]));
    expect(tripInput.parse(tripFormValues(fd))).toMatchObject({
      kind: 'trip',
      days: 3,
      startDate: null,
      companions: null,
      stops: [{ spotId: id, activity: null }],
    });
  });
  it('tripFormValues defaults a missing kind to trip and reads only that branch', () => {
    const trip = new FormData();
    trip.set('title', 'T');
    trip.set('stops', '[]');
    trip.set('moments', '[]');
    const tripValues = tripFormValues(trip);
    expect(tripValues).toMatchObject({ kind: 'trip', stops: '[]' });
    expect(tripValues).not.toHaveProperty('moments');

    const outing = new FormData();
    outing.set('kind', 'outing');
    outing.set('moments', '[]');
    outing.set('stops', '[]');
    const outingValues = tripFormValues(outing);
    expect(outingValues).toMatchObject({ kind: 'outing', moments: '[]' });
    expect(outingValues).not.toHaveProperty('stops');
    expect(outingValues).not.toHaveProperty('days');
  });
  it('tripInput rejects a missing stops field but accepts an explicit empty list', () => {
    const fd = new FormData();
    fd.set('kind', 'trip');
    fd.set('title', 'T');
    fd.set('status', 'planned');
    fd.set('days', '2');
    const r = tripInput.safeParse(tripFormValues(fd));
    expect(!r.success && r.error.issues[0].message).toBe(
      'Danh sách điểm chưa tải xong, hãy thử lại',
    );
    fd.set('stops', '[]');
    expect(tripInput.parse(tripFormValues(fd))).toMatchObject({ kind: 'trip', stops: [] });
  });
  it('tripInput caps a stop activity at the DB limit of 200', () => {
    const stops = (activity: string) => JSON.stringify([{ spotId: id, activity }]);
    const base = {
      kind: 'trip',
      title: 't',
      status: 'done',
      days: '1',
      companions: '',
      note: '',
      startDate: '',
    };
    expect(tripInput.safeParse({ ...base, stops: stops('x'.repeat(200)) }).success).toBe(true);
    const r = tripInput.safeParse({ ...base, stops: stops('x'.repeat(201)) });
    expect(!r.success && r.error.issues[0].message).toBe('Hoạt động tối đa 200 ký tự');
  });
  it('tripInput rejects bad date and days', () => {
    const base = { kind: 'trip', title: 't', status: 'done', stops: '[]' };
    expect(tripInput.safeParse({ ...base, days: '31' }).success).toBe(false);
    expect(tripInput.safeParse({ ...base, days: '2', startDate: '10/12/2026' }).success).toBe(
      false,
    );
  });
  it('outing parses an empty timeline and keeps the start date', () => {
    const fd = new FormData();
    fd.set('kind', 'outing');
    fd.set('title', 'Đi ăn');
    fd.set('status', 'planned');
    fd.set('note', '');
    fd.set('startDate', '2026-12-13');
    fd.set('moments', '[]');
    expect(tripInput.parse(tripFormValues(fd))).toMatchObject({
      kind: 'outing',
      moments: [],
      startDate: '2026-12-13',
      note: null,
    });
  });
  it('outing requires a start date before checking the format', () => {
    const base = {
      kind: 'outing',
      title: 't',
      status: 'planned',
      note: '',
      moments: '[]',
    };
    const blank = tripInput.safeParse({ ...base, startDate: '' });
    expect(!blank.success && blank.error.issues[0].message).toBe('Nhập ngày');
    const spaces = tripInput.safeParse({ ...base, startDate: '   ' });
    expect(!spaces.success && spaces.error.issues[0].message).toBe('Nhập ngày');
    const bad = tripInput.safeParse({ ...base, startDate: '10/12/2026' });
    expect(!bad.success && bad.error.issues[0].message).toBe('Ngày không hợp lệ');
  });
  it('outing rejects an impossible clock and accepts 09:00', () => {
    const moments = (at: string) => JSON.stringify([{ at, label: 'ăn', placeId: '' }]);
    const base = {
      kind: 'outing',
      title: 't',
      status: 'planned',
      note: '',
      startDate: '2026-12-13',
    };
    const bad = tripInput.safeParse({ ...base, moments: moments('25:00') });
    expect(!bad.success && bad.error.issues[0].message).toBe('Giờ không hợp lệ');
    expect(tripInput.parse({ ...base, moments: moments('09:00') })).toMatchObject({
      moments: [{ at: '09:00', label: 'ăn', placeId: null }],
    });
  });
  it('outing requires a label and caps it at 200 characters', () => {
    const moments = (label: string) => JSON.stringify([{ at: '09:00', label, placeId: '' }]);
    const base = {
      kind: 'outing',
      title: 't',
      status: 'done',
      note: '',
      startDate: '2026-12-13',
    };
    const long = tripInput.safeParse({ ...base, moments: moments('x'.repeat(201)) });
    expect(!long.success && long.error.issues[0].message).toBe('Việc làm tối đa 200 ký tự');
    const blank = tripInput.safeParse({ ...base, moments: moments('   ') });
    expect(!blank.success && blank.error.issues[0].message).toBe('Nhập việc làm');
  });
  it('outing caps the timeline at 50 moments', () => {
    const moments = JSON.stringify(
      Array.from({ length: 51 }, () => ({ at: '09:00', label: 'ăn', placeId: '' })),
    );
    const r = tripInput.safeParse({
      kind: 'outing',
      title: 't',
      status: 'planned',
      note: '',
      startDate: '2026-12-13',
      moments,
    });
    expect(!r.success && r.error.issues[0].message).toBe('Tối đa 50 mốc');
  });
  it('outing rejects a missing moments field but accepts an explicit empty list', () => {
    const fd = new FormData();
    fd.set('kind', 'outing');
    fd.set('title', 'T');
    fd.set('status', 'planned');
    fd.set('startDate', '2026-12-13');
    const r = tripInput.safeParse(tripFormValues(fd));
    expect(!r.success && r.error.issues[0].message).toBe(
      'Danh sách mốc chưa tải xong, hãy thử lại',
    );
    fd.set('moments', '[]');
    expect(tripInput.parse(tripFormValues(fd))).toMatchObject({ kind: 'outing', moments: [] });
  });
  it('outing placeId is a uuid or null', () => {
    const base = {
      kind: 'outing',
      title: 't',
      status: 'planned',
      note: '',
      startDate: '2026-12-13',
    };
    const moments = (placeId: string) => JSON.stringify([{ at: '09:00', label: 'ăn', placeId }]);
    const bad = tripInput.safeParse({ ...base, moments: moments('not-a-uuid') });
    expect(!bad.success && bad.error.issues[0].message).toBe('Quán không hợp lệ');
    expect(tripInput.parse({ ...base, moments: moments(id) })).toMatchObject({
      moments: [{ at: '09:00', label: 'ăn', placeId: id }],
    });
  });
  it('outing turns an empty placeId into null', () => {
    const r = tripInput.parse({
      kind: 'outing',
      title: 't',
      status: 'planned',
      note: '',
      startDate: '2026-12-13',
      moments: JSON.stringify([
        { at: '09:00', label: 'ăn', placeId: '' },
        { at: '10:00', label: 'về', placeId: id },
      ]),
    });
    expect(r).toMatchObject({
      moments: [
        { at: '09:00', label: 'ăn', placeId: null },
        { at: '10:00', label: 'về', placeId: id },
      ],
    });
  });
  it('outingPlaceName trims and bounds the shop name', () => {
    expect(outingPlaceName.parse('  Phở  ')).toBe('Phở');
    const blank = outingPlaceName.safeParse('   ');
    expect(!blank.success && blank.error.issues[0].message).toBe('Nhập tên quán');
    const long = outingPlaceName.safeParse('x'.repeat(101));
    expect(!long.success && long.error.issues[0].message).toBe('Tên tối đa 100 ký tự');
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
