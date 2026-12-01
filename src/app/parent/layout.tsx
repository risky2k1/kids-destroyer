import { canEnter } from '@/core/acl/access';
import { requireArea } from '@/core/auth/session';
import { requireModule } from '@/core/modules/server';
import { PATHS } from '@/core/routes';
import { AppHeader } from '@/app/_chrome/AppHeader';
import { AreaShell } from '@/app/_chrome/AreaShell';
import { PageBack } from '@/app/_chrome/PageBack';
import { getSettings } from '@/packages/settings';

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  await requireModule('kids-learning');
  const user = await requireArea('parent');
  const { siteName, logoUrl } = await getSettings();
  const canAdmin = canEnter('admin', user);
  const nav = canAdmin ? [{ href: PATHS.admin.root, label: 'Quản trị' }] : [];
  return (
    <AreaShell
      header={
        <AppHeader
          title="Phụ huynh"
          nav={nav}
          userName={user.displayName}
          logoUrl={logoUrl}
          siteName={siteName}
        />
      }
      maxWidth="max-w-5xl"
    >
      <PageBack canAdmin={canAdmin} />
      {children}
    </AreaShell>
  );
}
