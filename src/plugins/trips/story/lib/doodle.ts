import type { DoodleKey, StoryShape, StoryTrip } from './types';

/** plc_tags.icon → drawing. */
const BY_ICON = new Map<string, DoodleKey>([
  ['coffee', 'cup'],
  ['cooking-pot', 'pot'],
  ['soup', 'bowl'],
  ['sandwich', 'loaf'],
]);

export function pickShape(trip: StoryTrip): StoryShape {
  if (trip.doodle) return { kind: 'doodle', key: trip.doodle };
  if (trip.kind === 'trip' && trip.stops.length > 0)
    return { kind: 'province', code: trip.stops[0].spot.provinceCode };
  const key = trip.momentIcons.map((icon) => icon && BY_ICON.get(icon)).find(Boolean);
  return { kind: 'doodle', key: key || 'heart' };
}
