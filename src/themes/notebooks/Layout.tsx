import type { CSSProperties } from 'react';
import Link from 'next/link';
import { PATHS } from '@/core/routes';
import type { LayoutProps } from '@/core/themes';

const DESK = {
  '--site-header-h': '4rem',
  backgroundImage:
    'repeating-linear-gradient(91deg, transparent 0 38px, var(--desk-grain) 38px 40px, transparent 40px 97px, var(--desk-grain) 97px 98px)',
} as CSSProperties;

export function Layout({ siteName, logoUrl, actions, children }: LayoutProps) {
  return (
    <div className="flex flex-1 flex-col bg-(--desk)" style={DESK}>
      <header className="flex h-(--site-header-h) shrink-0 items-center gap-3 px-4 sm:px-8 lg:px-14">
        <Link
          href={PATHS.home}
          className="flex min-h-11 min-w-0 items-center gap-3 rounded-base outline-foreground focus-visible:outline-3"
        >
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- remote storage URL, small icon
            <img
              src={logoUrl}
              alt=""
              className="size-7 shrink-0 rounded-sm border-2 border-border object-cover"
            />
          )}
          <span className="truncate text-lg font-heading">{siteName}</span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
      </header>
      {children}
    </div>
  );
}
