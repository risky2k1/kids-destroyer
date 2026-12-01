import type { ReactNode } from 'react';
import Link from 'next/link';
import { signOut } from '@/app/(auth)/login/actions';
import { Button } from '@/themes/neobrutal/ui/button';
import { BrandMark } from './BrandMark';

type NavItem = { href: string; label: string };

export function AppHeader({
  title,
  nav = [],
  userName,
  logoUrl,
  siteName,
  right,
}: {
  title: ReactNode;
  nav?: NavItem[];
  userName?: string;
  logoUrl?: string | null;
  siteName?: string;
  right?: ReactNode;
}) {
  const showMark = logoUrl !== undefined || siteName !== undefined;
  return (
    <header className="border-border bg-secondary-background flex items-center gap-2 border-b-2 p-2 sm:gap-3 sm:p-3">
      {showMark && <BrandMark logoUrl={logoUrl} siteName={siteName} size={7} />}
      {typeof title === 'string' ? (
        <span className="truncate text-base font-bold sm:text-lg">{title}</span>
      ) : (
        title
      )}
      {nav.length > 0 && (
        <nav className="flex shrink-0 gap-1 sm:gap-2">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-base px-1.5 py-1 text-sm font-bold whitespace-nowrap hover:underline sm:px-2 sm:text-base"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        {userName && <span className="hidden text-sm sm:inline">{userName}</span>}
        {userName && (
          <form action={signOut}>
            <Button
              type="submit"
              variant="neutral"
              size="sm"
              className="h-8 px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm"
            >
              Đăng xuất
            </Button>
          </form>
        )}
        {right}
      </div>
    </header>
  );
}
