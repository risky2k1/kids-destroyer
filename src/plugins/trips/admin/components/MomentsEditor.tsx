'use client';

import { useRef, useState, useTransition } from 'react';
import { Plus, X } from 'lucide-react';
import { initialActionState } from '@/core/actions';
import { Button } from '@/themes/neobrutal/ui/button';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { createOutingPlace } from '../actions';
import { serializeMoments, type MomentDraft } from '../lib/moments';
import { matchesQuery } from '../lib/search';

type PlaceOption = { id: string; name: string };
type MomentRow = MomentDraft & { key: string };

function rowsFrom(initial: MomentDraft[]): MomentRow[] {
  return initial.map((moment, index) => ({ ...moment, key: `m-${index}` }));
}

export function MomentsEditor({
  initial,
  places: placesFromServer,
}: {
  initial: MomentDraft[];
  places: PlaceOption[];
}) {
  const [rows, setRows] = useState<MomentRow[]>(() => rowsFrom(initial));
  const [places, setPlaces] = useState(placesFromServer);
  const nextKey = useRef(0);
  const drafts = rows.map(({ at, label, placeId }) => ({ at, label, placeId }));

  function addRow() {
    const key = `n-${nextKey.current}`;
    nextKey.current += 1;
    setRows((prev) => [...prev, { key, at: '', label: '', placeId: null }]);
  }

  function update(key: string, patch: Partial<MomentDraft>) {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>Các mốc</Label>
      <input type="hidden" name="moments" value={serializeMoments(drafts)} />
      {rows.length === 0 && <p className="text-sm text-foreground/60">Chưa có mốc nào.</p>}
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <li
            key={row.key}
            className="flex flex-col gap-2 rounded-base border-2 border-border bg-secondary-background p-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="time"
                step={60}
                aria-label={`Giờ mốc ${index + 1}`}
                value={row.at}
                onChange={(e) => update(row.key, { at: e.target.value })}
                className="h-11 w-36 shrink-0"
              />
              <Input
                aria-label={`Việc làm mốc ${index + 1}`}
                placeholder="Việc làm"
                value={row.label}
                maxLength={200}
                onChange={(e) => update(row.key, { label: e.target.value })}
                className="h-11 min-w-40 flex-1"
              />
              <Button
                type="button"
                variant="neutral"
                size="icon"
                className="size-11 sm:size-11"
                aria-label="Bỏ mốc này"
                onClick={() => setRows((prev) => prev.filter((item) => item.key !== row.key))}
              >
                <X />
              </Button>
            </div>
            <PlaceControl
              places={places}
              placeId={row.placeId}
              onPick={(placeId) => update(row.key, { placeId })}
              onCreated={(place) => {
                setPlaces((prev) =>
                  prev.some((p) => p.id === place.id) ? prev : [...prev, place],
                );
                update(row.key, { placeId: place.id });
              }}
            />
          </li>
        ))}
      </ol>
      <Button type="button" variant="neutral" className="h-11 self-start" onClick={addRow}>
        <Plus /> Thêm mốc
      </Button>
    </div>
  );
}

function PlaceControl({
  places,
  placeId,
  onPick,
  onCreated,
}: {
  places: PlaceOption[];
  placeId: string | null;
  onPick: (placeId: string | null) => void;
  onCreated: (place: PlaceOption) => void;
}) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startAdd] = useTransition();
  const selected = placeId ? places.find((place) => place.id === placeId) : undefined;
  const typed = query.trim();
  const shown = typed === '' ? [] : places.filter((place) => matchesQuery(place.name, query));

  function addPlace() {
    const fd = new FormData();
    fd.set('name', query);
    startAdd(async () => {
      const res = await createOutingPlace(initialActionState, fd);
      if (res.place) {
        setError(null);
        setQuery('');
        onCreated(res.place);
        return;
      }
      setError(res.error ?? 'Không thêm được quán');
    });
  }

  if (placeId) {
    return (
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-heading">
          {selected?.name ?? '…'}
        </span>
        <Button
          type="button"
          variant="neutral"
          className="h-11 shrink-0"
          onClick={() => onPick(null)}
        >
          Bỏ quán
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Input
          aria-label="Tìm quán"
          placeholder="Tìm quán hoặc gõ tên mới"
          value={query}
          autoComplete="off"
          onChange={(e) => {
            setQuery(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault();
          }}
          className="h-11"
        />
        <Button
          type="button"
          variant="neutral"
          className="h-11 shrink-0"
          disabled={pending}
          onClick={addPlace}
        >
          {pending ? 'Đang thêm…' : 'Thêm quán'}
        </Button>
      </div>
      {error && <p className="text-sm text-danger-ink">{error}</p>}
      {typed !== '' && (
        <ul className="flex max-h-40 flex-col gap-1 overflow-y-auto">
          {shown.length === 0 && (
            <li className="text-sm text-foreground/60">Không có quán nào khớp.</li>
          )}
          {shown.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => onPick(place.id)}
                className="flex min-h-11 w-full items-center rounded-base px-2 text-left font-heading hover:bg-foreground/5"
              >
                <span className="truncate">{place.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
