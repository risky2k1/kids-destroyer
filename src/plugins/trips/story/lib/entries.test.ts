import { describe, expect, it } from 'vitest';
import { buildStory, vnToday } from './entries';
import { storyTrip } from './testTrip';

const TODAY = '2026-12-25';
const ids = (items: { trip: { id: string } }[]) => items.map((i) => i.trip.id);

describe('buildStory', () => {
  it('sorts past entries by date, then by creation', () => {
    const s = buildStory(
      [
        storyTrip({ id: 'c', startDate: '2026-03-01', createdAt: '2026-05-02T00:00:00Z' }),
        storyTrip({ id: 'b', startDate: '2026-03-01', createdAt: '2026-05-01T00:00:00Z' }),
        storyTrip({ id: 'a', startDate: '2026-02-01' }),
        storyTrip({ id: 'today', startDate: TODAY }),
      ],
      null,
      TODAY,
    );
    expect(ids(s.past)).toEqual(['a', 'b', 'c', 'today']);
  });

  it('puts planned and future entries last, dated before undated', () => {
    const s = buildStory(
      [
        storyTrip({ id: 'undated', status: 'planned', startDate: null }),
        storyTrip({ id: 'future', startDate: '2027-02-01' }),
        storyTrip({ id: 'planned', status: 'planned', startDate: '2027-01-01' }),
      ],
      null,
      TODAY,
    );
    expect(s.past).toEqual([]);
    expect(ids(s.upcoming)).toEqual(['planned', 'future', 'undated']);
    expect(s.upcoming.every((i) => i.lead === null && i.day === null)).toBe(true);
  });

  it('leaves out a finished trip without a date', () => {
    const s = buildStory([storyTrip({ kind: 'trip', startDate: null })], null, TODAY);
    expect([...s.past, ...s.upcoming]).toEqual([]);
  });

  it('counts days from the start, the first day being 1', () => {
    const trips = [storyTrip({ id: 'a' }), storyTrip({ id: 'b', startDate: '2026-01-31' })];
    const s = buildStory(trips, '2026-01-01', TODAY);
    expect(s.past.map((i) => i.day)).toEqual([1, 31]);
    expect(s.todayDay).toBe(359);
    expect(buildStory(trips, null, TODAY).startedOn).toBe('2026-01-01');
    expect(buildStory(trips, '2026-01-15', TODAY).past.map((i) => i.day)).toEqual([null, 17]);
  });

  it('writes a lead from the gap unless someone wrote one', () => {
    const s = buildStory(
      [
        storyTrip({ id: 'a' }),
        storyTrip({ id: 'b', startDate: '2026-01-04' }),
        storyTrip({ id: 'c', startDate: '2026-01-04', createdAt: '2026-02-01T00:00:00Z' }),
        storyTrip({ id: 'd', startDate: '2026-12-01', lead: 'Tự viết' }),
      ],
      null,
      TODAY,
    );
    expect(s.past.map((i) => i.lead)).toEqual([null, '3 ngày sau.', null, 'Tự viết']);
  });

  it('handles an empty story', () => {
    expect(buildStory([], null, TODAY)).toEqual({
      past: [],
      upcoming: [],
      startedOn: null,
      todayDay: null,
    });
  });
});

it('vnToday is the date in Vietnam', () => {
  expect(vnToday(new Date('2026-12-24T17:30:00Z'))).toBe('2026-12-25');
  expect(vnToday(new Date('2026-12-24T16:30:00Z'))).toBe('2026-12-24');
});
