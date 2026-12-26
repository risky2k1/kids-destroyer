'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import type { ActionState } from '@/core/actions';
import { can } from '@/core/acl/access';
import { requirePermission } from '@/core/auth/session';
import { PATHS } from '@/core/routes';
import { createClient } from '@/core/supabase/server';
import {
  TRIPS_PATHS,
  dbErrorMessage,
  highlightsInput,
  isGoogleMapsHost,
  orderMoments,
  outingPlaceName,
  parseMapsUrl,
  saveTripError,
  spotFormValues,
  spotInput,
  tripFormValues,
  tripInput,
  type Spot,
} from '@/plugins/trips/shared';
import { doodleInput, leadInput, storyErrorMessage } from '@/plugins/trips/story';
import { nextHop, startUrl } from './lib/mapsLink';

const PERMISSION = 'trips.manage';
const uuid = z.uuid();
const badId: ActionState = { ok: false, error: 'Không tìm thấy' };
/** `fk` overrides the shared 23503 text, which only fits deleteSpot. */
const fail = (error: { code?: string } | null, fk?: string): ActionState => ({
  ok: false,
  error: (error?.code === '23503' && fk) || dbErrorMessage(error),
});

function refresh(tripId?: string) {
  revalidatePath(PATHS.admin.root, 'layout');
  revalidatePath(TRIPS_PATHS.public);
  revalidatePath(TRIPS_PATHS.story);
  if (tripId) revalidatePath(TRIPS_PATHS.trip(tripId));
}

export async function saveTrip(_: ActionState, fd: FormData): Promise<ActionState> {
  await requirePermission(PERMISSION);
  const parsed = tripInput.safeParse(tripFormValues(fd));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const t = parsed.data;
  const rawId = fd.get('id');
  const existingId = typeof rawId === 'string' && rawId !== '' ? rawId : null;
  if (existingId && !uuid.safeParse(existingId).success) return badId;

  const outing = t.kind === 'outing';
  const sb = await createClient();
  const { data: id, error } = await sb.rpc('trp_save_trip', {
    p_trip: outing
      ? {
          title: t.title,
          status: t.status,
          kind: 'outing',
          days: 1,
          companions: null,
          note: t.note,
          start_date: t.startDate,
        }
      : {
          title: t.title,
          status: t.status,
          kind: 'trip',
          days: t.days,
          companions: t.companions,
          note: t.note,
          start_date: t.startDate,
        },
    p_stops: outing ? [] : t.stops.map((s) => ({ spot_id: s.spotId, activity: s.activity })),
    p_moments: outing
      ? orderMoments(t.moments).map((m) => ({ at: m.at, label: m.label, place_id: m.placeId }))
      : [],
    ...(existingId ? { p_id: existingId } : {}),
  });
  if (error)
    return {
      ok: false,
      error: saveTripError(error, 'Có điểm không còn tồn tại, hãy tải lại trang'),
    };
  refresh(id);
  if (!existingId) redirect(TRIPS_PATHS.admin);
  return { ok: true };
}

/** Which trips are in the story, and how they look there. Kept apart from trp_save_trip. */
export async function saveStoryEntry(_: ActionState, fd: FormData): Promise<ActionState> {
  await requirePermission(PERMISSION);
  await requirePermission('trips.story');
  const tripId = uuid.safeParse(fd.get('tripId'));
  if (!tripId.success) return badId;
  const doodle = doodleInput.safeParse(fd.get('doodle'));
  if (!doodle.success) return { ok: false, error: doodle.error.issues[0].message };
  const lead = leadInput.safeParse(fd.get('lead'));
  if (!lead.success) return { ok: false, error: lead.error.issues[0].message };
  const sb = await createClient();
  const { error } = await sb.from('trp_story_entries').upsert({
    trip_id: tripId.data,
    included: fd.get('included') === 'on',
    doodle: doodle.data,
    // An untouched lead must not undo what was written on the story page meanwhile.
    ...(fd.get('leadWas') === fd.get('lead') ? {} : { lead: lead.data }),
  });
  if (error) return { ok: false, error: storyErrorMessage(error) };
  refresh(tripId.data);
  return { ok: true };
}

export async function createOutingPlace(
  _: ActionState,
  fd: FormData,
): Promise<ActionState & { place?: { id: string; name: string } }> {
  const user = await requirePermission(PERMISSION);
  if (!can(user, 'places.manage')) {
    return { ok: false, error: 'Cần quyền quản lý Đi đâu để thêm quán' };
  }
  const parsed = outingPlaceName.safeParse(fd.get('name'));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const sb = await createClient();
  const { data, error } = await sb
    .from('plc_places')
    .insert({
      name: parsed.data,
      status: 'visited',
      origin: 'admin',
      review_status: 'approved',
    })
    .select('id')
    .single();
  if (error) return fail(error);
  // The editor keeps this place in client state. refresh() revalidates the admin
  // layout and would reload the open outing form, dropping unsaved moments.
  return { ok: true, place: { id: data.id, name: parsed.data } };
}

export async function deleteTrip(id: string): Promise<ActionState> {
  await requirePermission(PERMISSION);
  if (!uuid.safeParse(id).success) return badId;
  const sb = await createClient();
  const { error } = await sb.from('trp_trips').delete().eq('id', id);
  if (error) return fail(error);
  refresh(id);
  return { ok: true };
}

export async function createSpot(
  _: ActionState,
  fd: FormData,
): Promise<ActionState & { spot?: Spot }> {
  await requirePermission(PERMISSION);
  const parsed = spotInput.safeParse(spotFormValues(fd));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const s = parsed.data;
  const sb = await createClient();
  const { data, error } = await sb
    .from('trp_spots')
    .insert({
      name: s.name,
      lat: s.lat,
      lng: s.lng,
      province_code: s.provinceCode,
      maps_url: s.mapsUrl,
      note: s.note,
    })
    .select('id')
    .single();
  if (error) return fail(error, 'Tỉnh không hợp lệ');
  refresh();
  return { ok: true, spot: { id: data.id, ...s } };
}

export async function deleteSpot(id: string): Promise<ActionState> {
  await requirePermission(PERMISSION);
  if (!uuid.safeParse(id).success) return badId;
  const sb = await createClient();
  const { error } = await sb.from('trp_spots').delete().eq('id', id);
  if (error) return fail(error);
  refresh();
  return { ok: true };
}

const MAX_HOPS = 5;
const NO_COORDS = 'Không đọc được toạ độ, hãy bấm lên bản đồ';

/**
 * Coordinates from a pasted Google Maps link or bare "lat, lng" pair. Short links are followed by hand, and only while
 * every hop stays on a Google Maps host (SSRF guard); response bodies are never read.
 */
export async function resolveMapsLink(
  url: string,
): Promise<{ ok: true; lat: number; lng: number } | { ok: false; error: string }> {
  await requirePermission(PERMISSION);
  if (typeof url !== 'string') return { ok: false, error: NO_COORDS };
  const direct = parseMapsUrl(url);
  if (direct) return { ok: true, ...direct };
  const start = startUrl(url);
  if (!start || !isGoogleMapsHost(start.host)) return { ok: false, error: NO_COORDS };

  const signal = AbortSignal.timeout(5000);
  let current = start.href;
  try {
    for (let hop = 0; hop < MAX_HOPS; hop++) {
      const res = await fetch(current, { redirect: 'manual', signal, cache: 'no-store' });
      await res.body?.cancel();
      if (res.status < 300 || res.status >= 400) break;
      const next = nextHop(current, res.headers.get('location'));
      if (!next) break;
      current = next.href;
      const coords = parseMapsUrl(current);
      if (coords) return { ok: true, ...coords };
    }
  } catch {
    // timeout or network error: fall through to the friendly message
  }
  return { ok: false, error: NO_COORDS };
}

export async function saveProvinceHighlights(_: ActionState, fd: FormData): Promise<ActionState> {
  await requirePermission(PERMISSION);
  const parsed = highlightsInput.safeParse({
    code: fd.get('code'),
    highlights: fd.get('highlights'),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const sb = await createClient();
  const { data, error } = await sb
    .from('trp_provinces')
    .update({ highlights: parsed.data.highlights })
    .eq('code', parsed.data.code)
    .select('code');
  if (error) return fail(error);
  if (!data?.length) return badId;
  refresh();
  return { ok: true };
}
