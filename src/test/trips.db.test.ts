import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adminClient, anonClient, seedTwoFamilies, signInAs } from './db';

const PASSWORD = 'test-password-123';
const run = Math.random().toString(36).slice(2, 8);
const ROLE = `trips_mgr_${run}`;
const PROVINCE = `T-${run}`;
let s: Awaited<ReturnType<typeof seedTwoFamilies>>;
let manager: Awaited<ReturnType<typeof signInAs>>;

async function spot(name: string): Promise<string> {
  const { data, error } = await manager
    .from('trp_spots')
    .insert({ name: `${name} ${run}`, lat: 22.3, lng: 103.7, province_code: PROVINCE })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

beforeAll(async () => {
  s = await seedTwoFamilies();
  const admin = adminClient();
  const { error } = await admin.from('roles').insert({ id: ROLE, name: ROLE });
  if (error) throw error;
  const { error: rpErr } = await admin
    .from('role_permissions')
    .insert({ role_id: ROLE, permission: 'trips.manage' });
  if (rpErr) throw rpErr;
  const { error: provErr } = await admin
    .from('trp_provinces')
    .insert({ code: PROVINCE, name: `Tỉnh ${run}`, kind: 'Tỉnh' });
  if (provErr) throw provErr;
  const email = `trips-${run}@test.local`;
  const { data, error: uErr } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (uErr) throw uErr;
  const { error: pErr } = await admin
    .from('profiles')
    .insert({ id: data.user.id, role_id: ROLE, display_name: 'trips' });
  if (pErr) throw pErr;
  manager = await signInAs(email, PASSWORD);
});

// The public map shows every trip, so this run's rows must not outlive it.
afterAll(async () => {
  const admin = adminClient();
  await admin.from('trp_trips').delete().like('title', `% ${run}`); // stops cascade
  await admin.from('trp_spots').delete().eq('province_code', PROVINCE);
  await admin.from('trp_provinces').delete().eq('code', PROVINCE);
});

const trip = (title: string) => ({ title, status: 'planned', days: 3 });

describe('RLS: trips', () => {
  it('seed has 34 provinces', async () => {
    const { count, error } = await adminClient()
      .from('trp_provinces')
      .select('*', { count: 'exact', head: true })
      .not('code', 'like', 'T-%');
    expect(error).toBeNull();
    expect(count).toBe(34);
  });

  it('anon reads all four tables', async () => {
    const anon = anonClient();
    for (const t of ['trp_provinces', 'trp_spots', 'trp_trips', 'trp_trip_stops'] as const) {
      const { error } = await anon.from(t).select('*').limit(1);
      expect(error, t).toBeNull();
    }
  });

  it('anon and a parent cannot write', async () => {
    const { error } = await anonClient().from('trp_trips').insert(trip('X'));
    expect(error).not.toBeNull();
    const { error: pErr } = await s.parentA.client.from('trp_trips').insert(trip('X'));
    expect(pErr).not.toBeNull();
  });

  it('manager saves a trip with stops via trp_save_trip, replacing stops on edit', async () => {
    const a = await spot('A');
    const b = await spot('B');
    const { data: id, error } = await manager.rpc('trp_save_trip', {
      p_trip: trip(`Lai Châu ${run}`),
      p_stops: [
        { spot_id: b, activity: 'săn mây' },
        { spot_id: a, activity: null },
      ],
    });
    expect(error).toBeNull();
    const { data: stops } = await anonClient()
      .from('trp_trip_stops')
      .select('spot_id, activity')
      .eq('trip_id', id!)
      .order('position');
    expect(stops).toEqual([
      { spot_id: b, activity: 'săn mây' },
      { spot_id: a, activity: null },
    ]);

    const { data: same, error: eErr } = await manager.rpc('trp_save_trip', {
      p_id: id!,
      p_trip: { ...trip(`Lai Châu ${run}`), status: 'done', start_date: '2026-11-01' },
      p_stops: [{ spot_id: a, activity: 'đổ đèo' }],
    });
    expect(eErr).toBeNull();
    expect(same).toBe(id);
    const { data: after } = await anonClient()
      .from('trp_trip_stops')
      .select('spot_id, position')
      .eq('trip_id', id!);
    expect(after).toEqual([{ spot_id: a, position: 0 }]);
    const { data: row } = await anonClient()
      .from('trp_trips')
      .select('status, start_date')
      .eq('id', id!)
      .single();
    expect(row).toEqual({ status: 'done', start_date: '2026-11-01' });
  });

  it('parent cannot call trp_save_trip', async () => {
    const { error } = await s.parentA.client.rpc('trp_save_trip', {
      p_trip: trip('X'),
      p_stops: [],
    });
    expect(error).not.toBeNull();
  });

  it('deleting a spot used by a trip fails with 23503', async () => {
    const c = await spot('C');
    const { error } = await manager.rpc('trp_save_trip', {
      p_trip: trip(`Dùng C ${run}`),
      p_stops: [{ spot_id: c, activity: null }],
    });
    expect(error).toBeNull();
    const { error: dErr } = await manager.from('trp_spots').delete().eq('id', c);
    expect(dErr?.code).toBe('23503');
  });
});
