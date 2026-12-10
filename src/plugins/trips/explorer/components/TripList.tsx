import Link from 'next/link';
import { Badge } from '@/themes/neobrutal/ui/badge';
import {
  TRIPS_PATHS,
  daysLabel,
  tripProvinceCodes,
  type Province,
  type Trip,
} from '@/plugins/trips/shared';

export function TripList({
  trips,
  provinces,
  empty,
}: {
  trips: Trip[];
  provinces: Province[];
  empty: string;
}) {
  if (trips.length === 0) return <p className="text-sm text-foreground/70">{empty}</p>;
  const names = new Map(provinces.map((p) => [p.code, p.name]));
  return (
    <ul className="flex flex-col gap-2">
      {trips.map((t) => (
        <li key={t.id}>
          <Link
            href={TRIPS_PATHS.trip(t.id)}
            className="flex min-h-11 flex-col gap-1 rounded-base border-2 border-border bg-secondary-background p-3"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-heading">{t.title}</span>
              <Badge variant={t.status === 'done' ? 'success' : 'warning'}>
                {t.status === 'done' ? 'Đã đi' : 'Dự định'}
              </Badge>
            </span>
            <span className="text-sm text-foreground/70">
              {daysLabel(t.days)}
              {t.stops.length > 0 &&
                ` · ${tripProvinceCodes(t)
                  .map((c) => names.get(c) ?? c)
                  .join(', ')}`}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
