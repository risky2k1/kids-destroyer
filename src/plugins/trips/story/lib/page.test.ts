import { expect, it } from 'vitest';
import { buildStory } from './entries';
import { toStoryPage } from './page';
import { storyTrip } from './testTrip';

it('sends only what the page shows', () => {
  const spot = {
    id: 's',
    name: 'Bãi biển',
    lat: 10.123,
    lng: 104.456,
    provinceCode: '32',
    mapsUrl: 'riêng-link',
    note: 'riêng-điểm',
  };
  const trip = storyTrip({
    kind: 'trip',
    note: 'riêng-ghi-chú',
    companions: 'riêng-đi-cùng',
    stops: [{ spot, activity: 'Tắm' }],
    moments: [{ at: '09:00', label: 'Ăn', placeId: 'riêng-quán', placeName: 'Quán' }],
  });
  const page = toStoryPage(buildStory([trip], null, '2026-02-01'));
  const sent = JSON.stringify(page);
  expect(sent).not.toMatch(/riêng|10\.123|104\.456/);
  for (const text of ['Bãi biển', 'Tắm', '09:00', 'Quán']) expect(sent).toContain(text);
  expect(page.past[0].shape).toEqual({ kind: 'province', code: '32' });
});
