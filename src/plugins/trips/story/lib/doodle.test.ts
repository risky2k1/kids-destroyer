import { expect, it } from 'vitest';
import { pickShape } from './doodle';
import { storyTrip } from './testTrip';

const stop = (provinceCode: string) => ({
  spot: { id: 's', name: 'Điểm', lat: 0, lng: 0, provinceCode, mapsUrl: null, note: null },
  activity: null,
});
const heart = { kind: 'doodle', key: 'heart' };

it('a chosen doodle wins', () => {
  const t = storyTrip({ kind: 'trip', doodle: 'bike', stops: [stop('15')] });
  expect(pickShape(t)).toEqual({ kind: 'doodle', key: 'bike' });
});

it('a trip draws the province of its first stop', () => {
  const t = storyTrip({ kind: 'trip', stops: [stop('15'), stop('46')] });
  expect(pickShape(t)).toEqual({ kind: 'province', code: '15' });
  expect(pickShape(storyTrip({ kind: 'trip' }))).toEqual(heart);
});

it('an outing draws the first moment whose place has a known icon', () => {
  const pick = (momentIcons: (string | null)[]) => pickShape(storyTrip({ momentIcons }));
  expect(pick([null, 'flame', 'soup', 'coffee'])).toEqual({ kind: 'doodle', key: 'bowl' });
  expect(pick(['coffee'])).toEqual({ kind: 'doodle', key: 'cup' });
  expect(pick(['cooking-pot'])).toEqual({ kind: 'doodle', key: 'pot' });
  expect(pick(['sandwich'])).toEqual({ kind: 'doodle', key: 'loaf' });
  expect(pick([null, 'constructor'])).toEqual(heart);
});
