'use client';

import Link from 'next/link';
import { CalendarDays, Clock, ListOrdered, MapPin, Tag, Text } from 'lucide-react';
import { ConfirmDelete } from '@/core/ui/ConfirmDelete';
import { Chips, RecordTable } from '@/core/ui/RecordTable';
import { TRIPS_PATHS, daysLabel, tripProvinceCodes, type Trip } from '@/plugins/trips/shared';
import { Badge } from '@/core/kit/ui/badge';
import { deleteTrip } from '../actions';

const statusLabel = (t: Trip) => (t.status === 'done' ? 'Đã đi' : 'Dự định');
const kindLabel = (t: Trip) => (t.kind === 'outing' ? 'Đi chơi' : 'Du lịch');
const pointCount = (t: Trip) => (t.kind === 'outing' ? t.moments.length : t.stops.length);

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
          key: 'kind',
          label: 'Loại',
          icon: Tag,
          sortValue: kindLabel,
          filterValue: kindLabel,
          filterFacet: true,
          render: (t) => kindLabel(t),
        },
        {
          key: 'days',
          label: 'Thời gian',
          icon: CalendarDays,
          sortValue: (t) => (t.kind === 'outing' ? (t.startDate ?? '') : t.days),
          render: (t) =>
            t.kind === 'outing'
              ? t.startDate
                ? t.startDate.split('-').reverse().join('/')
                : '—'
              : daysLabel(t.days),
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
          sortValue: pointCount,
          render: pointCount,
        },
        {
          key: 'actions',
          label: '',
          icon: Text,
          className: 'w-px',
          render: (t) => (
            // The dialog is portalled, but React events still bubble to the row's click-to-edit.
            <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              <ConfirmDelete
                id={t.id}
                label={t.title}
                note="Lời nhắn trong Chuyện hai đứa (nếu có) cũng bị xoá."
                action={() => deleteTrip(t.id)}
              />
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
