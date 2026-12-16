import type { CSSProperties, ReactNode } from 'react';
import type { Principal } from '@/core/acl/access';
import { SidebarInset, SidebarProvider } from '@/themes/neobrutal/ui/sidebar';
import { AdminSidebar } from './AdminSidebar';

const hardShadow = 'shadow-[2px_2px_0_0_var(--color-border)]';

export function AdminShell({
  userName,
  siteName,
  logoUrl,
  principal,
  roleName,
  disabledIds = [],
  navBadges = {},
  children,
}: {
  userName: string;
  siteName: string;
  logoUrl?: string | null;
  principal: Principal;
  roleName: string;
  disabledIds?: readonly string[];
  navBadges?: Record<string, number>;
  children: ReactNode;
}) {
  return (
    <SidebarProvider
      className={`theme-blue h-dvh overflow-clip border-2 border-border bg-secondary-background ${hardShadow}`}
      style={{ '--sidebar-width': '13.5rem' } as CSSProperties}
    >
      <AdminSidebar
        userName={userName}
        siteName={siteName}
        logoUrl={logoUrl}
        principal={principal}
        roleName={roleName}
        disabledIds={disabledIds}
        badges={navBadges}
      />
      <SidebarInset className="min-w-0 overflow-clip">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-auto">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
