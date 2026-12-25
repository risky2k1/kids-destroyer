import { canEnter, type Principal } from '@/core/acl/access';
import { PATHS } from '@/core/routes';

type SiteActions = { link: { href: string; label: string } | null; signOut: boolean };

/** Header buttons of the public site. Kid mode never offers a way into adult areas. */
export function siteActions({
  user,
  kidMode,
  learningOn,
}: {
  user: Principal | null;
  kidMode: boolean;
  learningOn: boolean;
}): SiteActions {
  if (!user) return { link: { href: PATHS.login, label: 'Đăng nhập' }, signOut: false };
  if (kidMode && learningOn)
    return { link: { href: PATHS.kid.root, label: 'Làm bài' }, signOut: false };
  if (canEnter('admin', user))
    return { link: { href: PATHS.admin.root, label: 'Quản trị' }, signOut: true };
  // /parent belongs to the learning plugin and is a 404 without it.
  return {
    link: learningOn && user.familyId ? { href: PATHS.parent.root, label: 'Phụ huynh' } : null,
    signOut: true,
  };
}
