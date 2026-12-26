import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./actions', () => ({
  joinStory: vi.fn(),
  saveStorySettings: vi.fn(),
  saveLead: vi.fn(),
  saveNote: vi.fn(),
  deleteNote: vi.fn(),
}));

import { Story, type StoryProps } from './components/Story';
import { buildStory } from './lib/entries';
import { storyTrip } from './lib/testTrip';
import type { StoryPerson } from './lib/types';

const MINH: StoryPerson = { userId: 'u1', name: 'Minh', ink: 'blue' };
const AN: StoryPerson = { userId: 'u2', name: 'An', ink: 'pink' };
const trips = [
  storyTrip({
    id: 'a',
    title: 'Buổi đầu',
    moments: [{ at: '09:00', label: 'Ăn sáng', placeId: 'p', placeName: 'Quán quen' }],
    notes: [
      { id: 'n1', authorId: 'u1', body: '<b>đậm</b>' },
      { id: 'n2', authorId: 'u2', body: 'của An' },
    ],
  }),
  storyTrip({ id: 'b', title: 'Buổi hai', startDate: '2026-02-01', lead: 'Rồi một hôm' }),
  storyTrip({ id: 'c', title: 'Chuyến sắp tới', status: 'planned', startDate: null }),
];
const page = (over: Partial<StoryProps> = {}) =>
  renderToStaticMarkup(
    <Story
      story={buildStory(trips, null, '2026-12-25')}
      people={[MINH, AN]}
      me={{ userId: 'u1', displayName: 'Minh' }}
      today="2026-12-25"
      canManage={false}
      provinceShapes={{}}
      {...over}
    />,
  );
const EMPTY = { story: buildStory([], null, '2026-12-25') };
const count = (html: string, text: string) => html.split(text).length - 1;

describe('Story', () => {
  it('has every word in the server HTML, so it reads without scripts', () => {
    const html = page();
    for (const text of [
      'Buổi đầu',
      'Buổi hai',
      'Chuyến sắp tới',
      'Rồi một hôm',
      'của An',
      '09:00',
      'Ăn sáng',
      'Quán quen',
      '01/02/2026, ngày 32',
      'Ngày 359',
    ])
      expect(html, text).toContain(text);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('escapes notes', () => {
    expect(page()).toContain('&lt;b&gt;đậm&lt;/b&gt;');
    expect(page()).not.toContain('<b>đậm');
  });

  it('lets people change only their own notes', () => {
    const html = page();
    expect(count(html, 'aria-label="Sửa lời nhắn"')).toBe(1);
    expect(count(html, 'aria-label="Xóa lời nhắn')).toBe(1);
    expect(count(html, 'Viết thêm')).toBe(3);
  });

  it('gives a third person nothing to write with', () => {
    const html = page({ me: { userId: 'u3', displayName: 'Khách' } });
    expect(html).toContain('của An');
    for (const text of ['Viết thêm', 'Sửa lời nhắn', 'Xóa lời nhắn', 'Cài đặt', '<form'])
      expect(html, text).not.toContain(text);
  });

  it('asks a newcomer for a name and a free ink', () => {
    const me = { userId: 'u2', displayName: 'An' };
    const html = page({ people: [MINH], me });
    expect(html).toContain('value="An"');
    expect(html).toContain('value="pink"');
    expect(html).not.toContain('value="blue"');
    expect(html).not.toContain('name="startedOn"');
    expect(html).not.toContain('Viết thêm');
    expect(page({ people: [], me, askStart: true })).toContain('name="startedOn"');
  });

  it('explains an empty story, with a way in for the manager only', () => {
    const text = 'Chưa có trang nào. Cho một buổi đi chơi vào truyện nhé.';
    expect(page(EMPTY)).toContain(text);
    expect(page(EMPTY)).not.toContain('/admin/trips');
    expect(page({ ...EMPTY, canManage: true })).toContain('href="/admin/trips"');
    expect(page()).not.toContain(text);
  });
});
