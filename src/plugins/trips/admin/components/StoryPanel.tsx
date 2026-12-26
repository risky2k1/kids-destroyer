'use client';

import { startTransition, useState, type FormEvent } from 'react';
import { Button } from '@/core/kit/ui/button';
import { Input } from '@/core/kit/ui/input';
import { Label } from '@/core/kit/ui/label';
import { NativeSelect } from '@/core/kit/ui/native-select';
import { useActionToast } from '@/core/ui/useActionToast';
import type { Trip } from '@/plugins/trips/shared';
import { DOODLE_KEYS, DOODLE_LABELS, type DoodleKey } from '@/plugins/trips/story';
import { saveStoryEntry } from '../actions';

export type StoryPanelEntry = {
  included: boolean;
  doodle: DoodleKey | null;
  lead: string | null;
};

/** Puts a saved trip into "Chuyện hai đứa". Saved apart from the trip form. */
export function StoryPanel({ trip, entry }: { trip: Trip; entry: StoryPanelEntry | null }) {
  // The lead this form last loaded or saved, to tell whether it was touched.
  const [knownLead, setKnownLead] = useState(entry?.lead ?? '');
  const [, formAction, pending] = useActionToast(async (prev, fd: FormData) => {
    const result = await saveStoryEntry(prev, fd);
    if (result.ok) setKnownLead(String(fd.get('lead')));
    return result;
  }, 'Đã lưu');

  // By hand, so a rejected save keeps what was typed (see TripForm).
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-labelledby="story-panel"
      className="mx-3 mb-6 flex max-w-2xl flex-col gap-4 rounded-base border-2 border-border bg-secondary-background p-4"
    >
      <h2 id="story-panel" className="font-heading">
        Chuyện hai đứa
      </h2>
      <input type="hidden" name="tripId" value={trip.id} />
      <input type="hidden" name="leadWas" value={knownLead} />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          name="included"
          defaultChecked={entry?.included ?? false}
          className="size-5 accent-main"
        />
        Cho vào truyện
      </label>
      {trip.status === 'done' && !trip.startDate && (
        <p className="text-sm">Nhập ngày đi để hiện trong truyện.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="story-doodle">Hình vẽ</Label>
          <NativeSelect
            id="story-doodle"
            name="doodle"
            defaultValue={entry?.doodle ?? ''}
            className="h-11"
          >
            <option value="">Tự chọn</option>
            {DOODLE_KEYS.map((key) => (
              <option key={key} value={key}>
                {DOODLE_LABELS[key]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="story-lead">Lời dẫn</Label>
          <Input
            id="story-lead"
            name="lead"
            defaultValue={entry?.lead ?? ''}
            maxLength={120}
            placeholder="Để trống thì tự sinh"
            className="h-11"
          />
        </div>
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Đang lưu…' : 'Lưu truyện'}
      </Button>
    </form>
  );
}
