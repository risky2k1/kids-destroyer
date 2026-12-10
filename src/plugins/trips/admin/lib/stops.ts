export type DraftStop = { spotId: string; activity: string };

/** Swap a stop with its neighbour; no-op at the ends. */
export function moveStop(stops: DraftStop[], index: number, dir: -1 | 1): DraftStop[] {
  const j = index + dir;
  if (j < 0 || j >= stops.length) return stops;
  const next = [...stops];
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}

export const removeStop = (stops: DraftStop[], index: number): DraftStop[] =>
  stops.filter((_, i) => i !== index);

/** Appends; a trip may revisit the same spot. */
export const addStop = (stops: DraftStop[], spotId: string): DraftStop[] => [
  ...stops,
  { spotId, activity: '' },
];
