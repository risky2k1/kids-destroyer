import 'server-only';
import { createClient } from '@/core/supabase/server';
import { toTrip, TRIP_SELECT, type TripRow } from '@/plugins/trips/shared/server';
import type { DoodleKey, Ink, StoryPerson, StoryTrip } from './lib/types';

type StoryTripRow = TripRow & {
  trp_story_notes: { id: string; author_id: string; body: string; created_at: string }[];
};
type EntryRow = { lead: string | null; doodle: string | null; trp_trips: StoryTripRow };

const ENTRY_SELECT = `lead, doodle, trp_trips!inner(${TRIP_SELECT}, trp_story_notes(id, author_id, body, created_at))`;

/** place id → icon of its category tag. */
async function categoryIcons(placeIds: string[]): Promise<Map<string, string>> {
  if (placeIds.length === 0) return new Map();
  const sb = await createClient();
  const { data, error } = await sb
    .from('plc_place_tags')
    .select('place_id, plc_tags!inner(icon)')
    .eq('plc_tags.kind', 'category')
    .in('place_id', placeIds);
  if (error) throw new Error(error.message);
  return new Map(data.flatMap((r) => (r.plc_tags.icon ? [[r.place_id, r.plc_tags.icon]] : [])));
}

/** Everything in the story. RLS returns nothing without `trips.story`. */
export async function getStory(): Promise<{
  trips: StoryTrip[];
  people: StoryPerson[];
  startedOn: string | null;
}> {
  const sb = await createClient();
  const [entries, people, story] = await Promise.all([
    sb.from('trp_story_entries').select(ENTRY_SELECT).eq('included', true),
    sb.from('trp_story_people').select('user_id, name, ink').order('ink'),
    sb.from('trp_story').select('started_on').maybeSingle(),
  ]);
  const error = entries.error ?? people.error ?? story.error;
  if (error) throw new Error(error.message);

  const rows = entries.data as unknown as EntryRow[];
  const placeIds = rows.flatMap((r) => r.trp_trips.trp_moments.flatMap((m) => m.place_id ?? []));
  const icons = await categoryIcons([...new Set(placeIds)]);
  return {
    trips: rows.map((r) => {
      const trip = toTrip(r.trp_trips);
      return {
        ...trip,
        lead: r.lead,
        doodle: r.doodle as DoodleKey | null,
        momentIcons: trip.moments.map((m) => (m.placeId && icons.get(m.placeId)) || null),
        notes: [...r.trp_trips.trp_story_notes]
          .sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
          .map((n) => ({ id: n.id, authorId: n.author_id, body: n.body })),
      };
    }),
    people: people.data!.map((p) => ({ userId: p.user_id, name: p.name, ink: p.ink as Ink })),
    startedOn: story.data?.started_on ?? null,
  };
}

export type StoryEntrySettings = {
  included: boolean;
  doodle: DoodleKey | null;
  lead: string | null;
};

/** Settings of one trip for the admin panel; null when it was never in the story. */
export async function getStoryEntry(tripId: string): Promise<StoryEntrySettings | null> {
  const sb = await createClient();
  const { data, error } = await sb
    .from('trp_story_entries')
    .select('included, doodle, lead')
    .eq('trip_id', tripId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as StoryEntrySettings | null;
}
