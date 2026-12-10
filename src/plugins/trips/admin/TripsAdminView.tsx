import Link from 'next/link';
import { Route } from 'lucide-react';
import { PageHeader } from '@/core/ui/PageHeader';
import { TRIPS_PATHS, type Province, type Trip } from '@/plugins/trips/shared';
import { buttonVariants } from '@/themes/neobrutal/ui/button';
import { TripsTable } from './components/TripsTable';

export function TripsAdminView({ trips, provinces }: { trips: Trip[]; provinces: Province[] }) {
  const provinceNames = Object.fromEntries(provinces.map((p) => [p.code, p.name]));
  return (
    <>
      <PageHeader
        icon={Route}
        title="Chuyến đi"
        actions={
          <>
            <Link
              href={TRIPS_PATHS.provinces}
              className={buttonVariants({ variant: 'neutral', size: 'sm', className: 'h-7' })}
            >
              Tỉnh
            </Link>
            <Link
              href={TRIPS_PATHS.new}
              className={buttonVariants({
                size: 'sm',
                className: 'h-7 border-2 shadow-[2px_2px_0_0_var(--color-border)]',
              })}
            >
              + Thêm chuyến
            </Link>
          </>
        }
      />
      <TripsTable trips={trips} provinceNames={provinceNames} />
    </>
  );
}
