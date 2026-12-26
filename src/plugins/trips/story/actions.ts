'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { ActionState } from '@/core/actions';
import { can } from '@/core/acl/access';
import { getCurrentUser, type CurrentUser } from '@/core/auth/session';
import { createClient } from '@/core/supabase/server';
import { TRIPS_PATHS } from '@/plugins/trips/shared';
import { vnToday } from './lib/entries';
import { storyErrorMessage } from './lib/errors';
import { leadInput, noteInput, personInput, personName, startInput } from './lib/schema';

const uuid = z.uuid();
const NOT_FOUND: ActionState = { ok: false, error: 'Không tìm thấy' };
const invalid = (error: z.ZodError): ActionState => ({ ok: false, error: error.issues[0].message });

/** Returns an error instead of redirecting, so the page keeps what was typed. */
async function guard(): Promise<{ user: CurrentUser } | { denied: ActionState }> {
  const user = await getCurrentUser();
  if (!user) return { denied: { ok: false, error: 'Phiên đăng nhập đã hết, hãy đăng nhập lại' } };
  if (!can(user, 'trips.story'))
    return { denied: { ok: false, error: 'Bạn không có quyền làm việc này' } };
  return { user };
}

/** RLS hides rows instead of failing, so a write that hit nothing is an error too. */
function written(res: { data: unknown[] | null; error: { code?: string } | null }): ActionState {
  if (res.error) return { ok: false, error: storyErrorMessage(res.error) };
  if (!res.data?.length) return NOT_FOUND;
  revalidatePath(TRIPS_PATHS.story);
  return { ok: true };
}

export async function joinStory(_: ActionState, fd: FormData): Promise<ActionState> {
  const auth = await guard();
  if ('denied' in auth) return auth.denied;
  const person = personInput.safeParse({ name: fd.get('name'), ink: fd.get('ink') });
  if (!person.success) return invalid(person.error);
  // Only the first visitor is asked for the start date.
  const start = fd.has('startedOn') ? startInput(vnToday()).safeParse(fd.get('startedOn')) : null;
  if (start && !start.success) return invalid(start.error);

  const sb = await createClient();
  const people = sb.from('trp_story_people');
  const { error } = await people.insert({ user_id: auth.user.id, ...person.data });
  if (error) {
    // Joined already, from another tab or a try that failed below: carry on.
    const own =
      error.code === '23505' && (await people.select('user_id').eq('user_id', auth.user.id));
    if (!own || !own.data?.length) return { ok: false, error: storyErrorMessage(error) };
  }
  if (start) {
    // Both may be asked when they open the page together; the first answer stays.
    const res = await sb
      .from('trp_story')
      .upsert({ id: true, started_on: start.data }, { onConflict: 'id', ignoreDuplicates: true });
    if (res.error) return { ok: false, error: storyErrorMessage(res.error) };
  }
  // Only now: the refreshed page has no join form left to show an error in.
  revalidatePath(TRIPS_PATHS.story);
  return { ok: true };
}

export async function saveStorySettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const auth = await guard();
  if ('denied' in auth) return auth.denied;
  const name = personName.safeParse(fd.get('name'));
  if (!name.success) return invalid(name.error);
  const start = startInput(vnToday()).safeParse(fd.get('startedOn'));
  if (!start.success) return invalid(start.error);
  const sb = await createClient();
  const renamed = written(
    await sb
      .from('trp_story_people')
      .update({ name: name.data })
      .eq('user_id', auth.user.id)
      .select('user_id'),
  );
  // An untouched date must not undo what the other one changed meanwhile.
  if (!renamed.ok || fd.get('startedOnWas') === start.data) return renamed;
  return written(
    await sb.from('trp_story').upsert({ id: true, started_on: start.data }).select('id'),
  );
}

export async function saveLead(_: ActionState, fd: FormData): Promise<ActionState> {
  const auth = await guard();
  if ('denied' in auth) return auth.denied;
  const tripId = uuid.safeParse(fd.get('tripId'));
  if (!tripId.success) return NOT_FOUND;
  const lead = leadInput.safeParse(fd.get('lead'));
  if (!lead.success) return invalid(lead.error);
  const sb = await createClient();
  return written(
    await sb
      .from('trp_story_entries')
      .update({ lead: lead.data })
      .eq('trip_id', tripId.data)
      .select('trip_id'),
  );
}

export async function saveNote(_: ActionState, fd: FormData): Promise<ActionState> {
  const auth = await guard();
  if ('denied' in auth) return auth.denied;
  const tripId = uuid.safeParse(fd.get('tripId'));
  const id = fd.get('id') ? uuid.safeParse(fd.get('id')) : null;
  if (!tripId.success || (id && !id.success)) return NOT_FOUND;
  const body = noteInput.safeParse(fd.get('body'));
  if (!body.success) return invalid(body.error);
  const sb = await createClient();
  const notes = sb.from('trp_story_notes');
  return written(
    id
      ? await notes.update({ body: body.data }).eq('id', id.data).select('id')
      : await notes
          .insert({ trip_id: tripId.data, author_id: auth.user.id, body: body.data })
          .select('id'),
  );
}

export async function deleteNote(_: ActionState, fd: FormData): Promise<ActionState> {
  const auth = await guard();
  if ('denied' in auth) return auth.denied;
  const id = uuid.safeParse(fd.get('id'));
  if (!id.success) return NOT_FOUND;
  const sb = await createClient();
  return written(await sb.from('trp_story_notes').delete().eq('id', id.data).select('id'));
}
