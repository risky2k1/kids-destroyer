import 'server-only';
import { cookies } from 'next/headers';
import { KID_COOKIE } from '@/core/auth/kidSession';
import { getCurrentUser } from '@/core/auth/session';
import { disabledModules } from '@/core/modules/server';

/** Who is looking at the public site. Same optimistic kid-cookie check as the proxy. */
export async function siteViewer() {
  const [user, disabledIds, jar] = await Promise.all([
    getCurrentUser(),
    disabledModules(),
    cookies(),
  ]);
  return {
    user,
    disabledIds,
    kidMode: jar.has(KID_COOKIE),
    learningOn: !disabledIds.includes('kids-learning'),
  };
}
