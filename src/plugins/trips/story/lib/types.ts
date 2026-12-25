import type { Trip } from '@/plugins/trips/shared';

export type Ink = 'blue' | 'pink';

export const DOODLE_LABELS = {
  cup: 'Ly cà phê',
  pot: 'Nồi lẩu',
  bowl: 'Tô bún',
  loaf: 'Bánh mì',
  tower: 'Tháp Hồ Gươm',
  ticket: 'Vé phim',
  bike: 'Xe máy',
  heart: 'Trái tim',
} as const;
export type DoodleKey = keyof typeof DOODLE_LABELS;
export const DOODLE_KEYS = Object.keys(DOODLE_LABELS) as DoodleKey[];

export type StoryPerson = { userId: string; name: string; ink: Ink };
export type StoryNote = { id: string; authorId: string; body: string };
export type StoryTrip = Trip & {
  lead: string | null;
  doodle: DoodleKey | null;
  /** Category icon of each moment's place, same order as `moments`. */
  momentIcons: (string | null)[];
  notes: StoryNote[];
};
export type StoryShape = { kind: 'doodle'; key: DoodleKey } | { kind: 'province'; code: string };
export type StoryItem = {
  trip: StoryTrip;
  shape: StoryShape;
  /** Day count since the start; null before the start or without a date. */
  day: number | null;
  /** Written lead, or the automatic one. */
  lead: string | null;
};
