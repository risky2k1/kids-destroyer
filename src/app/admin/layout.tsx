import { can } from '@/core/acl/access';
import { requireArea } from '@/core/auth/session';
import { disabledModules } from '@/core/modules/server';
import { AdminShell } from '@/app/admin/_chrome/AdminShell';
import { getSettings } from '@/packages/settings';
import { countPendingPlaces } from '@/plugins/places/shared/server';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireArea('admin');
  const principal = {
    roleId: user.roleId,
    permissions: user.permissions,
    familyId: user.familyId,
  };
  const [{ siteName, logoUrl }, disabledIds, pendingPlaces] = await Promise.all([
    getSettings(),
    disabledModules(),
    can(principal, 'places.manage') ? countPendingPlaces() : Promise.resolve(0),
  ]);
  const navBadges: Record<string, number> =
    !disabledIds.includes('places') && pendingPlaces > 0 ? { places: pendingPlaces } : {};
  return (
    <AdminShell
      userName={user.displayName}
      siteName={siteName}
      logoUrl={logoUrl}
      principal={principal}
      roleName={user.roleName}
      disabledIds={disabledIds}
      navBadges={navBadges}
    >
      {children}
    </AdminShell>
  );
}
