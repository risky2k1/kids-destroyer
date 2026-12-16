import 'server-only';
import { cache } from 'react';
import { createClient } from '@/core/supabase/server';
import { fromRows, type AppSettings } from './lib/schemas';

/** Per-request cached; RLS lets anonymous visitors read only the name, logo and favicon. */
export const getSettings = cache(async (): Promise<AppSettings> => {
  const sb = await createClient();
  const { data } = await sb.from('settings').select('key, value');
  return fromRows(data ?? []);
});
