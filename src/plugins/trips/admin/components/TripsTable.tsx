'use client';

import Link from 'next/link';
import { CalendarDays, Clock, ListOrdered, MapPin, Text } from 'lucide-react';
import { ConfirmDelete } from '@/core/ui/ConfirmDelete';
import { Chips, RecordTable } from '@/core/ui/RecordTable';
import { TRIPS_PATHS, daysLabel, tripProvinceCodes, type Trip } from '@/plugins/trips/shared';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { deleteTrip } from '../actions';

const statusLabel = (t: Trip) => (t.status === 'done' ? 'Đã đi' : 'Dự định');

export function TripsTable({
  trips,
  provinceNames,
}: {
  trips: Trip[];
  provinceNames: Record<string, string>;
}) {
  const provinces = (t: Trip) => tripProvinceCodes(t).map((c) => provinceNames[c] ?? c);
  return (
    <RecordTable
      view={{ label: 'chuyến' }}
      columns={[
        {
          key: 'title',
          label: 'Chuyến',
          icon: Text,
          sortValue: (t) => t.title,
          filterValue: (t) => t.title,
          render: (t) => <span className="font-heading">{t.title}</span>,
        },
        {
          key: 'days',
          label: 'Thời gian',
          icon: CalendarDays,
          sortValue: (t) => t.days,
          render: (t) => daysLabel(t.days),
        },
        {
          key: 'status',
          label: 'Trạng thái',
          icon: Clock,
          sortValue: statusLabel,
          filterValue: statusLabel,
          filterFacet: true,
          render: (t) => (
            <Badge variant={t.status === 'done' ? 'success' : 'warning'}>{statusLabel(t)}</Badge>
          ),
        },
        {
          key: 'provinces',
          label: 'Tỉnh',
          icon: MapPin,
          filterValue: provinces,
          filterFacet: true,
          render: (t) => (t.stops.length > 0 ? <Chips items={provinces(t)} /> : '—'),
        },
        {
          key: 'stops',
          label: 'Số điểm',
          icon: ListOrdered,
          sortValue: (t) => t.stops.length,
          render: (t) => t.stops.length,
        },
        {
          key: 'actions',
          label: '',
          icon: Text,
          className: 'w-px',
          render: (t) => (
            // The dialog is portalled, but React events still bubble to the row's click-to-edit.
            <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              <ConfirmDelete id={t.id} label={t.title} action={() => deleteTrip(t.id)} />
            </div>
          ),
        },
      ]}
      rows={trips}
      getId={(t) => t.id}
      getHref={(t) => TRIPS_PATHS.edit(t.id)}
      empty="Chưa có chuyến nào."
      addRow={
        <Link href={TRIPS_PATHS.new} className="text-[13px] text-foreground/60">
          + Thêm chuyến
        </Link>
      }
    />
  );
}
