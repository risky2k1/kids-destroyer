'use client';

import { lazy, startTransition, Suspense, useState, type FormEvent, type ReactNode } from 'react';
import { useActionToast } from '@/core/ui/useActionToast';
import {
  DURATION_PRESETS,
  type Province,
  type Spot,
  type Trip,
  type TripStatus,
} from '@/plugins/trips/shared';
import { Button } from '@/themes/neobrutal/ui/button';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { Textarea } from '@/themes/neobrutal/ui/textarea';
import { saveTrip } from '../actions';
import { initialStops, serializeStops } from '../lib/stops';

// Separate chunk: the stops editor draws the map (vn-map.json), which the admin barrel would
// otherwise pull into every /admin/trips page via TripEditView. React.lazy, not next/dynamic,
// so the Suspense fallback below can carry this trip's stops.
const StopsEditor = lazy(() => import('./StopsEditor').then((m) => ({ default: m.StopsEditor })));

const chip =
  'inline-flex min-h-11 cursor-pointer items-center rounded-base border-2 border-border bg-secondary-background px-3 text-sm has-checked:bg-main has-checked:font-heading has-checked:text-main-foreground aria-pressed:bg-main aria-pressed:font-heading aria-pressed:text-main-foreground';
const STATUSES: { value: TripStatus; label: string }[] = [
  { value: 'planned', label: 'Dự định' },
  { value: 'done', label: 'Đã đi' },
];
const DAY_CHIPS = DURATION_PRESETS.filter((p) => p.key !== '5+');

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function TripForm({
  trip,
  spots,
  provinces,
}: {
  trip: Trip | null;
  spots: Spot[];
  provinces: Province[];
}) {
  const [, formAction, pending] = useActionToast(saveTrip, 'Đã lưu');
  const [status, setStatus] = useState<TripStatus>(trip?.status ?? 'planned');
  const [days, setDays] = useState(String(trip?.days ?? 1));

  // Dispatch by hand so a server-side rejection doesn't wipe the form (React resets action forms).
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Dialog forms (new spot, delete spot) are portalled but their submit still bubbles here.
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    // Fields scroll on their own; save is pinned at the bottom on mobile, an aside column on lg
    // (same 42rem + 16rem layout as the other admin forms).
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col lg:flex-row lg:items-start">
      <div className="min-h-0 flex-1 overflow-auto p-3 lg:max-w-[calc(42rem+1.5rem)] lg:self-stretch">
        <div className="flex max-w-2xl flex-col gap-4">
          {trip && <input type="hidden" name="id" value={trip.id} />}
          <Field label="Tên chuyến" htmlFor="title">
            <Input id="title" name="title" defaultValue={trip?.title} maxLength={100} required />
          </Field>

          <Field label="Trạng thái">
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <label key={s.value} className={chip}>
                  <input
                    type="radio"
                    name="status"
                    value={s.value}
                    checked={status === s.value}
                    onChange={() => setStatus(s.value)}
                    className="sr-only"
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </Field>

          <Field label="Số ngày" htmlFor="days">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="days"
                name="days"
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="h-11 w-20"
                required
              />
              {DAY_CHIPS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={days === p.key}
                  onClick={() => setDays(p.key)}
                  className={chip}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ngày đi (tuỳ chọn)" htmlFor="startDate">
              <Input
                id="startDate"
                name="startDate"
                type="date"
                defaultValue={trip?.startDate ?? ''}
                className="h-11"
              />
            </Field>
            <Field label="Đi cùng" htmlFor="companions">
              <Input
                id="companions"
                name="companions"
                defaultValue={trip?.companions ?? ''}
                maxLength={200}
                className="h-11"
              />
            </Field>
          </div>

          <Field label="Ghi chú" htmlFor="note">
            <Textarea
              id="note"
              name="note"
              defaultValue={trip?.note ?? ''}
              maxLength={2000}
              rows={3}
            />
          </Field>

          <Suspense
            fallback={
              // Until the editor loads, a save keeps the trip's stops exactly as they are.
              <div className="flex flex-col gap-2">
                <Label>Các điểm</Label>
                <input type="hidden" name="stops" value={serializeStops(initialStops(trip))} />
                <p className="text-sm text-foreground/60">Đang tải danh sách điểm…</p>
              </div>
            }
          >
            <StopsEditor initial={initialStops(trip)} spots={spots} provinces={provinces} />
          </Suspense>
        </div>
      </div>

      <div className="shrink-0 border-t border-border/10 p-3 lg:w-64 lg:border-t-0">
        <Button type="submit" disabled={pending} className="h-11 px-6 lg:w-full">
          {pending ? 'Đang lưu…' : 'Lưu'}
        </Button>
      </div>
    </form>
  );
}
