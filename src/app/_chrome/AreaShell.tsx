import type { ReactNode } from 'react';

export function AreaShell({
  header,
  maxWidth = 'max-w-5xl',
  children,
}: {
  header: ReactNode;
  maxWidth?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col overflow-clip">
      <div className="shrink-0">{header}</div>
      <main className="relative flex min-h-0 flex-1 flex-col overflow-auto">
        <div className={`mx-auto flex min-h-0 w-full flex-1 flex-col p-3 sm:p-4 ${maxWidth}`}>
          {children}
        </div>
      </main>
    </div>
  );
}
