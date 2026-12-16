'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  provinceStatuses,
  tripProvinceCodes,
  type Province,
  type Trip,
} from '@/plugins/trips/shared';
import { VnMap } from '@/plugins/trips/shared/map';
import { cardPosition, emptyPresetText, plannedForPreset } from '../lib/explorer';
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
  const cardRef = useRef<HTMLDivElement>(null);
  // Placed after render from the card's real size (long highlights make it tall).
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el || !hover) return;
    const pos = cardPosition(
      hover,
      { width: el.offsetWidth, height: el.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    el.style.left = `${pos.left}px`;
    el.style.top = `${pos.top}px`;
  }, [hover, hovered]);

  const close = () => {
    setSelected(null);
    setHover(null);
    // Focus returns to the clicked path; blur it so the map doesn't stay lifted.
    requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
  };

  return (
    // One viewport: phone stacks header / list / map; md+ puts the panel left, map right.
    <main className="mx-auto flex h-[calc(100dvh-var(--site-header-h,0px))] w-full max-w-6xl flex-col gap-4 overflow-hidden bg-background px-4 py-4 md:grid md:grid-cols-[22rem_1fr] md:grid-rows-[auto_1fr] md:py-6">
      <div className="flex shrink-0 flex-col gap-4">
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
      </div>
      {preset && (
        <div className="max-h-[30dvh] shrink-0 overflow-auto md:col-start-1 md:row-start-2 md:max-h-none md:min-h-0">
          <TripList trips={matching} provinces={provinces} empty={emptyPresetText(preset)} />
        </div>
      )}
      <VnMap
        fit
        zoomable
        className="min-h-0 flex-1 md:col-start-2 md:row-span-2 md:row-start-1"
        statuses={statuses}
        highlight={preset ? highlight : undefined}
        onProvinceHover={(code, at) => setHover(code && at ? { code, ...at } : null)}
        onProvinceClick={setSelected}
      />
      {hovered && hover && (
        <div
          ref={cardRef}
          className="pointer-events-none fixed z-40 hidden max-h-[calc(100dvh-1rem)] w-64 overflow-y-auto rounded-base border-2 border-border bg-background p-3 shadow-shadow md:block"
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
