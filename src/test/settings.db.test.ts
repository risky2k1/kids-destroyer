import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { adminClient, anonClient } from './db';

const hidden = `hidden_${Math.random().toString(36).slice(2, 8)}`;

describe('settings for anonymous visitors', () => {
  let inserted: string[] = [];
  beforeAll(async () => {
    // An existing site name is kept, and only rows added here are removed afterwards.
    const { data, error } = await adminClient()
      .from('settings')
      .upsert(
        [
          { key: hidden, value: 'x' },
          { key: 'site_name', value: 'T-CMS' },
        ],
        { ignoreDuplicates: true },
      )
      .select('key');
    if (error) throw error;
    inserted = data.map((row) => row.key);
  });
  afterAll(async () => {
    await adminClient().from('settings').delete().in('key', inserted);
  });

  it('reads only the display keys', async () => {
    const { data, error } = await anonClient().from('settings').select('key');
    expect(error).toBeNull();
    const keys = data!.map((row) => row.key);
    expect(keys).toContain('site_name');
    expect(keys).not.toContain(hidden);
    expect(['site_name', 'logo_url', 'favicon_url']).toEqual(expect.arrayContaining(keys));
  });

  it('cannot write', async () => {
    const { data } = await anonClient()
      .from('settings')
      .update({ value: 'hacked' })
      .eq('key', 'site_name')
      .select('key');
    expect(data ?? []).toEqual([]);
  });
});
