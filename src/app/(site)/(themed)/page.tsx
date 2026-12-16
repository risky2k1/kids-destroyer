import { redirect } from 'next/navigation';
import { showcaseItems } from '@/core/modules';
import { PATHS } from '@/core/routes';
import { PLUGINS } from '@/plugins/registry';
import { activeTheme } from '@/themes';
import { siteViewer } from './_chrome/viewer';

export default async function Home() {
  const { user, disabledIds, kidMode, learningOn } = await siteViewer();

  // Not in proxy: a leftover kid cookie without a session or the plugin would land on /login or a 404.
  if (user && kidMode && learningOn) redirect(PATHS.kid.root);

  return (
    <activeTheme.Home
      intro="Mấy ứng dụng nhỏ và món quà mình tự làm."
      items={showcaseItems(PLUGINS, disabledIds).map((item) => ({
        ...item,
        needsLogin: item.needsLogin && !user,
      }))}
    />
  );
}
