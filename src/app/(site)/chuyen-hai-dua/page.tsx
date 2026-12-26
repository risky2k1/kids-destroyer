import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { can } from '@/core/acl/access';
import { KID_COOKIE } from '@/core/auth/kidSession';
import { getCurrentUser } from '@/core/auth/session';
import { requireModule } from '@/core/modules/server';
import { PATHS } from '@/core/routes';
import { shareMeta } from '@/packages/seo';
import { TRIPS_PATHS } from '@/plugins/trips/shared';
import { StoryView } from '@/plugins/trips/story/server';

export const metadata = shareMeta({
  title: 'Chuyện hai đứa',
  description: 'Một nét bút, viết mãi chưa xong',
  path: TRIPS_PATHS.story,
  index: false,
});

export default async function Page() {
  await requireModule('trips');
  const user = await getCurrentUser();
  if (!user) redirect(PATHS.login);
  if ((await cookies()).has(KID_COOKIE)) redirect(PATHS.kid.root);
  if (!can(user, 'trips.story')) notFound();
  return <StoryView user={user} />;
}
