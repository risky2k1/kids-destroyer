import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/core/auth/session', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/core/supabase/server', () => ({ createClient: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/core/auth/session';
import { createClient } from '@/core/supabase/server';
import { deleteNote, joinStory, saveLead, saveNote, saveStorySettings } from './actions';

const ID = '11111111-1111-4111-8111-111111111111';
const prev = { ok: false };
const form = (values: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
};
type Result = { data?: unknown; error?: { code: string } | null };

/** Records writes; every chain resolves to `result`. */
function db(result: Result = { data: [{ id: ID }], error: null }) {
  const calls: { table: string; op: string; value?: unknown; options?: unknown }[] = [];
  const from = (table: string) => {
    const chain: Record<string, unknown> = {
      then: (ok: (r: Result) => unknown) => Promise.resolve(result).then(ok),
    };
    for (const op of ['insert', 'update', 'upsert', 'delete'])
      chain[op] = (value?: unknown, options?: unknown) => (
        calls.push({ table, op, value, ...(options ? { options } : {}) }),
        chain
      );
    for (const op of ['eq', 'select']) chain[op] = () => chain;
    return chain;
  };
  vi.mocked(createClient).mockResolvedValue({ from } as never);
  return calls;
}

const user = (permissions: string[]) =>
  ({ id: 'me', roleId: 'x', permissions, familyId: null }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(user(['trips.story']));
});

const VALID = [
  ['joinStory', joinStory, { name: 'Minh', ink: 'blue' }],
  ['saveStorySettings', saveStorySettings, { name: 'Minh', startedOn: '2026-01-01' }],
  ['saveLead', saveLead, { tripId: ID, lead: 'x' }],
  ['saveNote', saveNote, { tripId: ID, body: 'x' }],
  ['deleteNote', deleteNote, { id: ID }],
] as const;

describe('story actions', () => {
  it.each(VALID)('%s checks trips.story before the database', async (_, action, values) => {
    // An error, not a redirect: the page must keep what was typed.
    vi.mocked(getCurrentUser).mockResolvedValueOnce(null);
    expect(await action(prev, form(values))).toEqual({
      ok: false,
      error: 'Phiên đăng nhập đã hết, hãy đăng nhập lại',
    });
    vi.mocked(getCurrentUser).mockResolvedValueOnce(user(['trips.manage']));
    expect(await action(prev, form(values))).toEqual({
      ok: false,
      error: 'Bạn không có quyền làm việc này',
    });
    expect(createClient).not.toHaveBeenCalled();
  });

  it.each([
    ['saveLead', saveLead, { tripId: 'x', lead: 'x' }],
    ['saveNote', saveNote, { tripId: 'x', body: 'x' }],
    ['saveNote edit', saveNote, { tripId: ID, id: 'x', body: 'x' }],
    ['deleteNote', deleteNote, { id: 'x' }],
  ] as const)('%s refuses a bad id', async (_, action, values) => {
    expect(await action(prev, form(values))).toEqual({ ok: false, error: 'Không tìm thấy' });
    expect(createClient).not.toHaveBeenCalled();
  });

  it.each([
    ['saveLead', saveLead, { tripId: ID, lead: 'x' }],
    ['saveNote edit', saveNote, { tripId: ID, id: ID, body: 'x' }],
    ['deleteNote', deleteNote, { id: ID }],
    ['saveStorySettings', saveStorySettings, { name: 'Minh', startedOn: '2026-01-01' }],
  ] as const)('%s reports a write that hit no row', async (_, action, values) => {
    db({ data: [], error: null });
    expect(await action(prev, form(values))).toEqual({ ok: false, error: 'Không tìm thấy' });
  });

  it('writes a note as the signed-in user, whatever the form says', async () => {
    const calls = db();
    expect(await saveNote(prev, form({ tripId: ID, body: ' chào ', author_id: 'other' }))).toEqual({
      ok: true,
    });
    expect(calls).toEqual([
      {
        table: 'trp_story_notes',
        op: 'insert',
        value: { trip_id: ID, author_id: 'me', body: 'chào' },
      },
    ]);
  });

  it('edits a note in place when given its id', async () => {
    const calls = db();
    await saveNote(prev, form({ tripId: ID, id: ID, body: 'sửa' }));
    expect(calls).toEqual([{ table: 'trp_story_notes', op: 'update', value: { body: 'sửa' } }]);
  });

  it('clears a blank lead', async () => {
    const calls = db();
    await saveLead(prev, form({ tripId: ID, lead: '  ' }));
    expect(calls[0].value).toEqual({ lead: null });
  });

  it('joins with a start date only when the form has one', async () => {
    let calls = db();
    await joinStory(prev, form({ name: 'Minh', ink: 'blue' }));
    expect(calls.map((c) => c.table)).toEqual(['trp_story_people']);
    calls = db();
    await joinStory(prev, form({ name: 'Minh', ink: 'blue', startedOn: '2026-01-01' }));
    expect(calls.map((c) => c.table)).toEqual(['trp_story_people', 'trp_story']);
    calls = db();
    const bad = await joinStory(prev, form({ name: 'Minh', ink: 'blue', startedOn: '9999-01-01' }));
    expect(bad.ok).toBe(false);
    expect(calls).toEqual([]);
  });

  it('never replaces a start date someone already set', async () => {
    const calls = db();
    await joinStory(prev, form({ name: 'An', ink: 'pink', startedOn: '2026-01-01' }));
    expect(calls[1]).toMatchObject({ op: 'upsert', options: { ignoreDuplicates: true } });
  });

  it('lets someone who already joined carry on', async () => {
    db({ data: [{ user_id: 'me' }], error: { code: '23505' } });
    expect(await joinStory(prev, form({ name: 'Minh', ink: 'blue' }))).toEqual({ ok: true });
  });

  it('refreshes the page only when joining went through', async () => {
    db({ data: null, error: { code: '42501' } });
    await joinStory(prev, form({ name: 'Minh', ink: 'blue', startedOn: '2026-01-01' }));
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('settings leave an untouched start date alone', async () => {
    const calls = db();
    const values = { name: 'Minh', startedOn: '2026-01-01' };
    await saveStorySettings(prev, form({ ...values, startedOnWas: '2026-01-01' }));
    expect(calls.map((c) => c.table)).toEqual(['trp_story_people']);
    await saveStorySettings(prev, form({ ...values, startedOnWas: '2026-01-02' }));
    expect(calls.at(-1)!.table).toBe('trp_story');
  });

  it('names a taken ink', async () => {
    db({ data: null, error: { code: '23505' } });
    expect(await joinStory(prev, form({ name: 'Minh', ink: 'blue' }))).toEqual({
      ok: false,
      error: 'Màu này vừa có người chọn',
    });
  });
});
