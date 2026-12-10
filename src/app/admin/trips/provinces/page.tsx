import { Suspense } from 'react';
import { CardGridSkeleton } from '@/core/ui/PageSkeletons';
import { ProvincesAdminView } from '@/plugins/trips/admin';
import { listProvinces } from '@/plugins/trips/shared/server';

async function ProvincesContent() {
  return <ProvincesAdminView provinces={await listProvinces()} />;
}

export default function Page() {
  return (
    <Suspense fallback={<CardGridSkeleton count={6} cols={3} />}>
      <ProvincesContent />
    </Suspense>
  );
}
