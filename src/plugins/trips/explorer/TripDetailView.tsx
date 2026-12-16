import { BackLink } from '@/core/ui/BackLink';
import { Badge } from '@/core/kit/ui/badge';
import { TRIPS_PATHS, daysLabel, type Province, type Trip } from '@/plugins/trips/shared';
import { VnMap } from '@/plugins/trips/shared/map';
import { formatViDate } from './lib/explorer';

export function TripDetailView({ trip, provinces }: { trip: Trip; provinces: Province[] }) {
  const names = new Map(provinces.map((p) => [p.code, p.name]));
  const statuses = Object.fromEntries(trip.stops.map((s) => [s.spot.provinceCode, trip.status]));
  const pins = trip.stops.map((s, i) => ({
    lat: s.spot.lat,
    lng: s.spot.lng,
    label: String(i + 1),
    title: s.spot.name,
  }));
  return (
    // One viewport: phone stacks header / map / scrolling details; md+ puts details left, map right.
    <main className="mx-auto flex h-[calc(100dvh-var(--site-header-h,0px))] w-full max-w-6xl flex-col gap-4 overflow-hidden bg-background px-4 py-4 md:grid md:grid-cols-[24rem_1fr] md:grid-rows-[auto_1fr] md:py-6">
      <div className="flex shrink-0 flex-col gap-2">
        <BackLink href={TRIPS_PATHS.public} label="Chuyến đi" />
        <h1 className="font-heading text-3xl">{trip.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant={trip.status === 'done' ? 'success' : 'warning'}>
            {trip.status === 'done' ? 'Đã đi' : 'Dự định'}
          </Badge>
          <span>{daysLabel(trip.days)}</span>
          {trip.startDate && <span>Đi ngày {formatViDate(trip.startDate)}</span>}
        </div>
      </div>
      {trip.stops.length > 0 && (
        <VnMap
          fit
          zoomable
          className="h-[38dvh] shrink-0 md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto md:min-h-0"
          statuses={statuses}
          pins={pins}
          focus="pins"
        />
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto md:col-start-1 md:row-start-2">
        {trip.companions && <p>Đi cùng: {trip.companions}</p>}
        {trip.note && <p className="whitespace-pre-line">{trip.note}</p>}
        {trip.stops.length === 0 ? (
          <p className="text-foreground/70">Chuyến này chưa có điểm nào</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {trip.stops.map((s, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-base border-2 border-border bg-secondary-background p-3"
              >
                <span className="font-heading">{i + 1}</span>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-heading">{s.spot.name}</span>
                  <span className="text-sm text-foreground/70">
                    {names.get(s.spot.provinceCode) ?? s.spot.provinceCode}
                  </span>
                  {s.activity && <span className="text-sm">{s.activity}</span>}
                  <a
                    href={
                      s.spot.mapsUrl ?? `https://www.google.com/maps?q=${s.spot.lat},${s.spot.lng}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center text-sm underline"
                  >
                    Mở Google Maps
                  </a>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}
