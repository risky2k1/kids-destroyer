import type { ReactNode } from 'react';
import Link from 'next/link';
import { signOut } from '@/app/(auth)/login/actions';
import { Button } from '@/core/kit/ui/button';
import { cn } from '@/core/kit/lib/utils';
import { shareTitle } from '@/packages/seo';
import { getSettings } from '@/packages/settings';
import { activeTheme } from '@/themes';
import { siteActions } from './_chrome/siteActions';
import { siteViewer } from './_chrome/viewer';

export default async function ThemedLayout({ children }: { children: ReactNode }) {
  const [viewer, settings] = await Promise.all([siteViewer(), getSettings()]);
  const actions = siteActions(viewer);
  return (
    <div className={cn('contents', activeTheme.className)}>
      <activeTheme.Layout
        siteName={shareTitle(settings.siteName)}
        logoUrl={settings.logoUrl}
        actions={
          <>
            {actions.link && (
              <Button
                variant="neutral"
                nativeButton={false}
                render={<Link href={actions.link.href} />}
              >
                {actions.link.label}
              </Button>
            )}
            {actions.signOut && (
              <form action={signOut}>
                <Button type="submit" variant="neutral">
                  Đăng xuất
                </Button>
              </form>
            )}
          </>
        }
      >
        {children}
      </activeTheme.Layout>
    </div>
  );
}
