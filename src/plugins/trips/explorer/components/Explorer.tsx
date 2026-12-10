'use client';

import { useMemo, useState } from 'react';
import {
  provinceStatuses,
  tripProvinceCodes,
  DURATION_PRESETS,
  type Province,
  type Trip,
} from '@/plugins/trips/shared';
import { VnMap } from '@/plugins/trips/shared/map';
import { plannedForPreset } from '../lib/explorer';
import { DurationFilter } from './DurationFilter';
import { ProvinceCard } from './ProvinceCard';
import { ProvinceDialog } from './ProvinceDialog';
import { TripList } from './TripList';

const LEGEND = [
  ['bg-chart-4', 'Đã đi'],
  ['bg-chart-3', 'Dự định'],
  ['bg-secondary-background', 'Chưa đi'],
];

export function Explorer({ trips, provinces }: { trips: Trip[]; provinces: Province[] }) {
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [preset, setPreset] = useState<string | null>(null);

  const statuses = useMemo(() => provinceStatuses(trips), [trips]);
  const byCode = useMemo(() => new Map(provinces.map((p) => [p.code, p])), [provinces]);
  const matching = useMemo(() => (preset ? plannedForPreset(trips, preset) : []), [trips, preset]);
  const highlight = useMemo(() => [...new Set(matching.flatMap(tripProvinceCodes))], [matching]);
  const hovered = hover && !selected ? byCode.get(hover.code) : undefined;

  const close = () => {
    setSelected(null);
    setHover(null);
    // Focus returns to the clicked path; blur it so the map doesn't stay lifted.
    requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 bg-background px-4 py-6">
      <h1 className="font-heading text-3xl">Chuyến đi</h1>
      <ul className="flex flex-wrap gap-4 text-sm">
        {LEGEND.map(([cls, label]) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`${cls} inline-block size-4 rounded-base border-2 border-border`} />
            {label}
          </li>
        ))}
      </ul>
      <DurationFilter value={preset} onChange={setPreset} />
      {preset && (
        <TripList
          trips={matching}
          provinces={provinces}
          empty={`Chưa có chuyến dự định nào ${DURATION_PRESETS.find((p) => p.key === preset)?.label}`}
        />
      )}
      <VnMap
        statuses={statuses}
        highlight={highlight}
        onProvinceHover={(code, at) => setHover(code && at ? { code, ...at } : null)}
        onProvinceClick={setSelected}
      />
      {hovered && hover && (
        <div
          className="pointer-events-none fixed z-40 hidden w-64 rounded-base border-2 border-border bg-background p-3 shadow-shadow md:block"
          style={{
            left: Math.min(hover.x + 16, window.innerWidth - 272),
            top: Math.min(hover.y + 16, window.innerHeight - 220),
          }}
        >
          <ProvinceCard province={hovered} trips={trips} />
        </div>
      )}
      <ProvinceDialog
        province={selected ? (byCode.get(selected) ?? null) : null}
        trips={trips}
        provinces={provinces}
        onClose={close}
      />
    </main>
  );
}
