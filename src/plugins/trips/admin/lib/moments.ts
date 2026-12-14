import type { Trip } from '@/plugins/trips/shared';

export type MomentDraft = { at: string; label: string; placeId: string | null };

/** Editor rows. `placeName` stays on the server trip and is not submitted. */
export const initialMoments = (trip: Trip | null): MomentDraft[] =>
  (trip?.moments ?? []).map(({ at, label, placeId }) => ({ at, label, placeId }));

/** The `moments` form field. */
export const serializeMoments = (moments: MomentDraft[]): string => JSON.stringify(moments);
