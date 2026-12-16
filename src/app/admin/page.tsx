import { Suspense } from 'react';
import { House } from 'lucide-react';
import { disabledModules } from '@/core/modules/server';
import { PageHeader } from '@/core/ui/PageHeader';
import { DashboardSkeleton } from '@/core/ui/PageSkeletons';
import { DashboardView } from '@/plugins/kids-learning/dashboard';

export default async function AdminHome() {
  const disabled = await disabledModules();
  if (disabled.includes('kids-learning')) {
    return (
      <>
        <PageHeader icon={House} title="Tổng quan" />
        <div className="p-4 text-sm text-foreground/60">
          Chưa có plugin nào cung cấp trang tổng quan.
        </div>
      </>
    );
  }
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardView />
    </Suspense>
  );
}
