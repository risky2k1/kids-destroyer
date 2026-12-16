import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signOut } from '@/app/(auth)/login/actions';
import { BrandMark } from '@/app/_chrome/BrandMark';
import { canEnter } from '@/core/acl/access';
import { KID_COOKIE } from '@/core/auth/kidSession';
import { getCurrentUser } from '@/core/auth/session';
import { showcaseItems } from '@/core/modules';
import { disabledModules } from '@/core/modules/server';
import { PATHS } from '@/core/routes';
import { shareTitle } from '@/packages/seo';
import { getSettings } from '@/packages/settings';
import { PLUGINS } from '@/plugins/registry';
import { HomeScreen } from '@/themes/neobrutal/site/HomeScreen';
import { Button } from '@/themes/neobrutal/ui/button';
import { COVERS } from './_home/covers';

export default async function Home() {
  const [user, disabledIds, settings, jar] = await Promise.all([
    getCurrentUser(),
    disabledModules(),
    getSettings(),
    cookies(),
  ]);
  const learningOn = !disabledIds.includes('kids-learning');

  // Not in proxy: a leftover kid cookie without a session or the plugin would land on /login or a 404.
  if (user && learningOn && jar.has(KID_COOKIE)) redirect(PATHS.kid.root);

  const area = !user
    ? { href: PATHS.login, label: 'Đăng nhập' }
    : canEnter('admin', user)
      ? { href: PATHS.admin.root, label: 'Quản trị' }
      : learningOn
        ? { href: PATHS.parent.root, label: 'Phụ huynh' }
        : null;

  return (
    <HomeScreen
      siteName={shareTitle(settings.siteName)}
      logo={settings.logoUrl ? <BrandMark logoUrl={settings.logoUrl} size={7} /> : null}
      intro="Mấy ứng dụng nhỏ và món quà mình tự làm."
      actions={
        <>
          {area && (
            <Button variant="neutral" nativeButton={false} render={<Link href={area.href} />}>
              {area.label}
            </Button>
          )}
          {user && (
            <form action={signOut}>
              <Button type="submit" variant="neutral">
                Đăng xuất
              </Button>
            </form>
          )}
        </>
      }
      books={showcaseItems(PLUGINS, disabledIds).map((item) => ({
        key: item.key,
        kind: item.kind,
        title: item.title,
        lines: [item.description, ...(item.needsLogin && !user ? ['Cần đăng nhập'] : [])],
        href: item.href,
        coverClass: item.coverClass,
        art: COVERS[item.key],
      }))}
    />
  );
}
