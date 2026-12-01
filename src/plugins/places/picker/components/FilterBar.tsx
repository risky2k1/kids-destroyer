'use client';

import type { ReactNode } from 'react';
import {
  PRICE_LABELS,
  PRICE_LEVELS,
  TIME_SLOT_OPTIONS,
  TagIcon,
  type Tag,
} from '@/plugins/places/shared';
import type { Filters, PickMode } from '../lib/pick';

const MODES: { id: PickMode; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'visited', label: 'Quán quen' },
  { id: 'wishlist', label: 'Quán mới' },
];
const RATINGS: { value: number | null; label: string }[] = [
  { value: null, label: 'Tất cả' },
  { value: 3, label: '≥ 3★' },
  { value: 4, label: '≥ 4★' },
  { value: 5, label: '5★' },
];

// Same raised + press-in feel as the kit Button (e.g. the shuffle button).
const PRESSABLE =
  'rounded-base border-2 border-border bg-secondary-background shadow-shadow transition-all hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none';

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 text-sm aria-pressed:bg-main aria-pressed:text-main-foreground aria-pressed:translate-x-boxShadowX aria-pressed:translate-y-boxShadowY aria-pressed:shadow-none ${PRESSABLE}`}
    >
      {children}
    </button>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-heading uppercase text-foreground/60">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

type Props = {
  filters: Filters;
  onChange: (f: Filters) => void;
  tags: Tag[];
  clockLabel: string;
};

export function FilterBar({ filters, onChange, tags, clockLabel }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const tagRow = (
    kind: Tag['kind'],
    label: string,
    key: 'categoryIds' | 'dishIds' | 'vibeIds' | 'areaIds',
  ) => {
    const ofKind = tags.filter((t) => t.kind === kind);
    if (ofKind.length === 0) return null;
    return (
      <Row label={label}>
        {ofKind.map((t) => (
          <Chip
            key={t.id}
            active={filters[key].includes(t.id)}
            onClick={() => set({ [key]: toggle(filters[key], t.id) })}
          >
            <TagIcon tag={t} className="size-4" />
            {t.name}
          </Chip>
        ))}
      </Row>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={filters.mode === m.id}
            onClick={() => set({ mode: m.id })}
            className={`min-h-11 text-sm font-heading aria-selected:bg-main aria-selected:text-main-foreground aria-selected:translate-x-boxShadowX aria-selected:translate-y-boxShadowY aria-selected:shadow-none ${PRESSABLE}`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <Row label="Giờ mở cửa">
        {TIME_SLOT_OPTIONS.map((slot) => (
          <Chip
            key={slot.id}
            active={filters.timeSlot === slot.id}
            onClick={() => set({ timeSlot: slot.id })}
          >
            {slot.id === 'now' ? `${slot.label} (${clockLabel})` : slot.label}
          </Chip>
        ))}
      </Row>
      {tagRow('category', 'Loại', 'categoryIds')}
      {tagRow('dish', 'Món', 'dishIds')}
      {tagRow('vibe', 'Vibe', 'vibeIds')}
      {tagRow('area', 'Khu', 'areaIds')}
      <Row label="Giá">
        {PRICE_LEVELS.map((p) => (
          <Chip
            key={p}
            active={filters.prices.includes(p)}
            onClick={() => set({ prices: toggle(filters.prices, p) })}
          >
            {PRICE_LABELS[p]}
          </Chip>
        ))}
      </Row>
      <Row label="Sao">
        {RATINGS.map((r) => (
          <Chip
            key={r.label}
            active={filters.minRating === r.value}
            onClick={() => set({ minRating: r.value })}
          >
            {r.label}
          </Chip>
        ))}
      </Row>
    </div>
  );
}
