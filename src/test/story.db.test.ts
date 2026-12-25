import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adminClient, anonClient, seedTwoFamilies, signInAs } from './db';

const PASSWORD = 'test-password-123';
const run = Math.random().toString(36).slice(2, 8);
const PERMISSIONS = {
  manager: ['trips.manage'],
  partner: ['trips.story'],
  owner: ['trips.manage', 'trips.story'],
  third: ['trips.story'],
} as const;
type Who = keyof typeof PERMISSIONS;
type User = { id: string; client: Awaited<ReturnType<typeof signInAs>> };
const TABLES = ['trp_story', 'trp_story_people', 'trp_story_entries', 'trp_story_notes'] as const;

const users = {} as Record<Who, User>;
let parent: User['client'];
let shown: string; // outing in the story
let hidden: string; // outing outside the story
/** Story start date that was there before the run, put back afterwards. */
let oldStart: { started_on: string } | null = null;
let ready = false;

async function createUser(who: Who): Promise<User> {
  const admin = adminClient();
  const role = `story_${who}_${run}`;
  const { error } = await admin.from('roles').insert({ id: role, name: role });
  if (error) throw error;
  const { error: rpErr } = await admin
    .from('role_permissions')
    .insert(PERMISSIONS[who].map((permission) => ({ role_id: role, permission })));
  if (rpErr) throw rpErr;
  const email = `story-${who}-${run}@test.local`;
  const { data, error: uErr } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (uErr) throw uErr;
  const { error: pErr } = await admin
    .from('profiles')
    .insert({ id: data.user.id, role_id: role, display_name: who });
  if (pErr) throw pErr;
  return { id: data.user.id, client: await signInAs(email, PASSWORD) };
}

async function outing(title: string): Promise<string> {
  const { data, error } = await users.owner.client.rpc('trp_save_trip', {
    p_trip: {
      title: `${title} ${run}`,
      status: 'done',
      kind: 'outing',
      days: 1,
      companions: null,
      start_date: '2026-01-02',
      note: null,
    },
    p_stops: [],
    p_moments: [{ at: '10:00', label: 'Mốc', place_id: null }],
  });
  if (error) throw error;
  return data;
}

const entry = async (tripId: string) =>
  (await adminClient().from('trp_story_entries').select('*').eq('trip_id', tripId).maybeSingle())
    .data;

async function addNote(who: Who, body: string, tripId = shown): Promise<string> {
  const { data, error } = await users[who].client
    .from('trp_story_notes')
    .insert({ trip_id: tripId, author_id: users[who].id, body })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

beforeAll(async () => {
  const admin = adminClient();
  const { data: people, error } = await admin.from('trp_story_people').select('user_id');
  if (error) throw error;
  // Only two inks exist; this suite needs both and must not remove somebody's real rows.
  if (people.length) throw new Error('Local trp_story_people is not empty; cannot run this suite');
  oldStart = (await admin.from('trp_story').select('started_on').maybeSingle()).data;
  ready = true;

  parent = (await seedTwoFamilies()).parentA.client;
  for (const who of Object.keys(PERMISSIONS) as Who[]) users[who] = await createUser(who);
  shown = await outing('Trong truyện');
  hidden = await outing('Ngoài truyện');

  for (const [who, ink] of [
    ['owner', 'blue'],
    ['partner', 'pink'],
  ] as const) {
    const { error: e } = await users[who].client
      .from('trp_story_people')
      .insert({ user_id: users[who].id, name: who, ink });
    if (e) throw e;
  }
  const { error: eErr } = await users.owner.client
    .from('trp_story_entries')
    .insert({ trip_id: shown, included: true });
  if (eErr) throw eErr;
  const { error: sErr } = await users.owner.client
    .from('trp_story')
    .upsert({ id: true, started_on: '2026-01-01' });
  if (sErr) throw sErr;
}, 60_000);

afterAll(async () => {
  if (!ready) return;
  const admin = adminClient();
  const ids = Object.values(users).map((u) => u.id);
  await admin.from('trp_trips').delete().like('title', `% ${run}`); // entries and notes cascade
  await admin.from('trp_story_people').delete().in('user_id', ids);
  if (oldStart) await admin.from('trp_story').upsert({ id: true, ...oldStart });
  else await admin.from('trp_story').delete().eq('id', true);
  for (const id of ids) {
    await admin.from('profiles').delete().eq('id', id);
    await admin.auth.admin.deleteUser(id);
  }
  await admin.from('roles').delete().like('id', `story_%_${run}`);
});

describe('RLS: story', () => {
  it('anon, a parent and the manager read nothing from the four tables', async () => {
    await addNote('owner', 'riêng tư');
    for (const [name, client] of [
      ['anon', anonClient()],
      ['parent', parent],
      ['manager', users.manager.client],
    ] as const)
      for (const table of TABLES) {
        const { data } = await client.from(table).select('*');
        expect(data ?? [], `${name} ${table}`).toEqual([]);
      }
    // Control: the rows exist and a member sees them.
    for (const table of TABLES) {
      const { data, error } = await users.partner.client.from(table).select('*');
      expect(error, table).toBeNull();
      expect(data!.length, table).toBeGreaterThan(0);
    }
  });

  it('partner reads an included outing and its moments, not another outing', async () => {
    const { client } = users.partner;
    const { data: trips } = await client
      .from('trp_trips')
      .select('id, trp_moments(label)')
      .in('id', [shown, hidden]);
    expect(trips).toEqual([{ id: shown, trp_moments: [{ label: 'Mốc' }] }]);
    const { data: moments } = await client.from('trp_moments').select('id').eq('trip_id', hidden);
    expect(moments).toEqual([]);
  });

  it('partner cannot insert an entry, set included or change doodle', async () => {
    const { client } = users.partner;
    const { error } = await client
      .from('trp_story_entries')
      .insert({ trip_id: hidden, included: true });
    expect(error?.code).toBe('42501');
    for (const change of [{ included: false }, { doodle: 'cup' }, { trip_id: hidden }]) {
      const { error: e } = await client
        .from('trp_story_entries')
        .update(change)
        .eq('trip_id', shown);
      expect(e?.code, JSON.stringify(change)).toBe('42501');
    }
    expect(await entry(shown)).toMatchObject({ included: true, doodle: null });
    expect(await entry(hidden)).toBeNull();
  });

  it('partner edits lead', async () => {
    const { error } = await users.partner.client
      .from('trp_story_entries')
      .update({ lead: 'Lời dẫn' })
      .eq('trip_id', shown);
    expect(error).toBeNull();
    expect((await entry(shown))?.lead).toBe('Lời dẫn');
  });

  it('third, without an ink, cannot edit lead or started_on or add a note', async () => {
    const { client, id } = users.third;
    await client.from('trp_story_entries').update({ lead: 'Chen vào' }).eq('trip_id', shown);
    expect((await entry(shown))?.lead).not.toBe('Chen vào');
    await client.from('trp_story').update({ started_on: '2020-01-01' }).eq('id', true);
    const { data } = await adminClient().from('trp_story').select('started_on').single();
    expect(data?.started_on).toBe('2026-01-01');
    const { error } = await client
      .from('trp_story_notes')
      .insert({ trip_id: shown, author_id: id, body: 'x' });
    expect(error).not.toBeNull();
  });

  it('third taking a used ink fails with 23505', async () => {
    const { client, id } = users.third;
    const { error } = await client
      .from('trp_story_people')
      .insert({ user_id: id, name: 'third', ink: 'blue' });
    expect(error?.code).toBe('23505');
  });

  it("nobody can change their ink, or edit another person's name", async () => {
    const { client, id } = users.partner;
    const { error } = await client
      .from('trp_story_people')
      .update({ ink: 'blue' })
      .eq('user_id', id);
    expect(error?.code).toBe('42501');
    await client.from('trp_story_people').update({ name: 'hack' }).eq('user_id', users.owner.id);
    const { data } = await client.from('trp_story_people').select('name, ink').order('ink');
    expect(data).toEqual([
      { name: 'owner', ink: 'blue' },
      { name: 'partner', ink: 'pink' },
    ]);
  });

  it("partner cannot update or delete the owner's note, nor write one as the owner", async () => {
    const note = await addNote('owner', 'của owner');
    const { client } = users.partner;
    await client.from('trp_story_notes').update({ body: 'sửa trộm' }).eq('id', note);
    await client.from('trp_story_notes').delete().eq('id', note);
    const { data } = await adminClient().from('trp_story_notes').select('body').eq('id', note);
    expect(data).toEqual([{ body: 'của owner' }]);
    const { error } = await client
      .from('trp_story_notes')
      .insert({ trip_id: shown, author_id: users.owner.id, body: 'giả danh' });
    expect(error?.code).toBe('42501');
  });

  it('partner edits and deletes their own note but cannot move it to another trip', async () => {
    const note = await addNote('partner', 'nháp');
    const { client } = users.partner;
    const { data } = await client
      .from('trp_story_notes')
      .update({ body: 'xong' })
      .eq('id', note)
      .select('body');
    expect(data).toEqual([{ body: 'xong' }]);
    const { error } = await client
      .from('trp_story_notes')
      .update({ trip_id: hidden })
      .eq('id', note);
    expect(error?.code).toBe('42501');
    const { data: gone } = await client
      .from('trp_story_notes')
      .delete()
      .eq('id', note)
      .select('id');
    expect(gone).toEqual([{ id: note }]);
  });

  it('a note on a trip that is not included is rejected', async () => {
    const { error } = await users.owner.client
      .from('trp_story_notes')
      .insert({ trip_id: hidden, author_id: users.owner.id, body: 'x' });
    expect(error?.code).toBe('42501');
  });

  it('included false then true keeps notes and lead', async () => {
    const id = await outing('Tắt bật');
    const { client } = users.owner;
    await client.from('trp_story_entries').insert({ trip_id: id, included: true, lead: 'giữ' });
    const note = await addNote('partner', 'còn đây', id);
    const set = (included: boolean) =>
      client.from('trp_story_entries').update({ included }).eq('trip_id', id);
    expect((await set(false)).error).toBeNull();
    const seen = () => users.partner.client.from('trp_trips').select('id').eq('id', id);
    expect((await seen()).data).toEqual([]);
    expect((await set(true)).error).toBeNull();
    expect((await seen()).data).toEqual([{ id }]);
    expect((await entry(id))?.lead).toBe('giữ');
    const { data } = await client.from('trp_story_notes').select('id').eq('trip_id', id);
    expect(data).toEqual([{ id: note }]);
  });

  it('deleting a trip removes its entry and notes; deleting a member profile fails with 23503', async () => {
    const id = await outing('Xoá');
    await users.owner.client.from('trp_story_entries').insert({ trip_id: id, included: true });
    await addNote('partner', 'mất theo', id);
    // The manager cannot see the story, yet the cascade must still work.
    const { error } = await users.manager.client.from('trp_trips').delete().eq('id', id);
    expect(error).toBeNull();
    expect(await entry(id)).toBeNull();
    const { data } = await adminClient().from('trp_story_notes').select('id').eq('trip_id', id);
    expect(data).toEqual([]);
    const { error: pErr } = await adminClient()
      .from('profiles')
      .delete()
      .eq('id', users.partner.id);
    expect(pErr?.code).toBe('23503');
  });
});
