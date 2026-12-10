import type { ReactNode } from 'react';
import { requirePermission } from '@/core/auth/session';
import { requireModule } from '@/core/modules/server';

export default async function Layout({ children }: { children: ReactNode }) {
  await requireModule('trips');
  await requirePermission('trips.manage');
  return children;
}
