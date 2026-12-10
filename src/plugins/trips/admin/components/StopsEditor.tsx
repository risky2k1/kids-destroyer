'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { ConfirmDelete } from '@/core/ui/ConfirmDelete';
import type { Province, Spot } from '@/plugins/trips/shared';
import { VnMap } from '@/plugins/trips/shared/map';
import { Button } from '@/themes/neobrutal/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/themes/neobrutal/ui/dialog';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { deleteSpot } from '../actions';
import { addStop, moveStop, removeStop, serializeStops, type DraftStop } from '../lib/stops';
import { matchesQuery } from '../lib/search';
import { SpotCreator } from './SpotCreator';

export function StopsEditor({
  initial,
  spots,
  provinces,
}: {
  initial: DraftStop[];
  spots: Spot[];
  provinces: Province[];
}) {
  const [stops, setStops] = useState(initial);
  // Spots created here, until the revalidated page brings them in `spots`.
  const [added, setAdded] = useState<Spot[]>([]);
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState('');

  const names = useMemo(() => new Map(provinces.map((p) => [p.code, p.name])), [provinces]);
  const byId = useMemo(() => new Map([...added, ...spots].map((s) => [s.id, s])), [added, spots]);
  const shown = spots.filter((s) => matchesQuery(s.name, query));
  const used = new Set(stops.map((s) => s.spotId));
  const pins = stops.flatMap((st, i) => {
    const s = byId.get(st.spotId);
    return s ? [{ lat: s.lat, lng: s.lng, label: String(i + 1), title: s.name }] : [];
  });

  const pick = (spotId: string) => {
    setStops((prev) => addStop(prev, spotId));
    setPicking(false);
  };
  const setActivity = (i: number, activity: string) =>
    setStops((prev) => prev.map((s, j) => (j === i ? { ...s, activity } : s)));

  return (
    <div className="flex flex-col gap-2">
      <Label>Các điểm</Label>
      <input type="hidden" name="stops" value={serializeStops(stops)} />
      {stops.length === 0 && <p className="text-sm text-foreground/60">Chưa có điểm nào.</p>}
      <ol className="flex flex-col gap-2">
        {stops.map((st, i) => {
          const s = byId.get(st.spotId);
          return (
            <li
              key={`${i}-${st.spotId}`}
              className="flex flex-wrap items-center gap-2 rounded-base border-2 border-border bg-secondary-background p-2"
            >
              <span className="w-6 text-center font-heading">{i + 1}</span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-heading">{s?.name ?? '…'}</span>
                <span className="text-xs text-foreground/60">
                  {s ? (names.get(s.provinceCode) ?? s.provinceCode) : ''}
                </span>
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="neutral"
                  size="icon"
                  className="size-11 sm:size-11"
                  aria-label="Lên trên"
                  disabled={i === 0}
                  onClick={() => setStops((prev) => moveStop(prev, i, -1))}
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  variant="neutral"
                  size="icon"
                  className="size-11 sm:size-11"
                  aria-label="Xuống dưới"
                  disabled={i === stops.length - 1}
                  onClick={() => setStops((prev) => moveStop(prev, i, 1))}
                >
                  <ArrowDown />
                </Button>
                <Button
                  type="button"
                  variant="neutral"
                  size="icon"
                  className="size-11 sm:size-11"
                  aria-label="Bỏ điểm này"
                  onClick={() => setStops((prev) => removeStop(prev, i))}
                >
                  <X />
                </Button>
              </div>
              <Input
                aria-label={`Hoạt động ở điểm ${i + 1}`}
                placeholder="Làm gì ở đây? (tuỳ chọn)"
                value={st.activity}
                onChange={(e) => setActivity(i, e.target.value)}
                maxLength={200}
                className="h-11 basis-full"
              />
            </li>
          );
        })}
      </ol>

      <Dialog
        open={picking}
        onOpenChange={(next) => {
          if (next) setQuery('');
          setPicking(next);
        }}
      >
        <DialogTrigger
          render={<Button type="button" variant="neutral" className="h-11 self-start" />}
        >
          <Plus /> Thêm điểm
        </DialogTrigger>
        <DialogContent className="flex max-h-[90dvh] flex-col p-4 sm:max-w-md sm:p-6">
          <DialogHeader>
            <DialogTitle>Thêm điểm</DialogTitle>
          </DialogHeader>
          <Input
            aria-label="Tìm điểm"
            placeholder="Tìm theo tên…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11"
          />
          <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            {shown.length === 0 && (
              <li className="text-sm text-foreground/60">Không có điểm nào khớp.</li>
            )}
            {shown.map((s) => (
              <li key={s.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => pick(s.id)}
                  className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-base px-2 text-left hover:bg-foreground/5"
                >
                  <span className="truncate font-heading">{s.name}</span>
                  <span className="text-xs text-foreground/60">
                    {names.get(s.provinceCode) ?? s.provinceCode}
                  </span>
                </button>
                {/* A spot in this draft can't go: saving would then point at a missing spot. */}
                {!used.has(s.id) && (
                  <div className="[&_button]:size-11 [&_button]:opacity-100">
                    <ConfirmDelete id={s.id} label={s.name} action={() => deleteSpot(s.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          <SpotCreator
            provinces={provinces}
            onCreated={(spot) => {
              setAdded((prev) => [...prev, spot]);
              pick(spot.id);
            }}
          />
        </DialogContent>
      </Dialog>

      {pins.length > 0 && <VnMap pins={pins} focus="pins" className="max-w-sm" />}
    </div>
  );
}
