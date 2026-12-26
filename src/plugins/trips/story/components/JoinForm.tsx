'use client';

import { joinStory } from '../actions';
import { useSave } from '../hooks/useSave';
import type { Ink } from '../lib/types';
import { SaveButtons } from './SaveButtons';

const INK_LABELS: Record<Ink, string> = { blue: 'Mực xanh', pink: 'Mực hồng' };

/** First visit of one of the two: a name and an ink, plus the start date when nobody set it. */
export function JoinForm({
  name,
  inks,
  startedOn,
  today,
}: {
  name: string;
  /** Inks nobody has taken. */
  inks: Ink[];
  /** Suggested start date; null when the story already has one. */
  startedOn: string | null;
  today: string;
}) {
  const { onSubmit, pending, error } = useSave(joinStory);
  return (
    <form onSubmit={onSubmit} className="story-form story-join">
      <h2>Bạn là ai trong truyện này?</h2>
      <label>
        Tên của bạn
        <input name="name" defaultValue={name} maxLength={30} required autoComplete="off" />
      </label>
      <fieldset>
        <legend>Màu mực</legend>
        {inks.map((ink, i) => (
          <label key={ink} className="story-ink" data-ink={ink}>
            <input type="radio" name="ink" value={ink} defaultChecked={i === 0} required />
            {INK_LABELS[ink]}
          </label>
        ))}
      </fieldset>
      {startedOn && (
        <label>
          Ngày bắt đầu
          <input type="date" name="startedOn" defaultValue={startedOn} max={today} required />
        </label>
      )}
      <SaveButtons pending={pending} error={error} label="Vào truyện" />
    </form>
  );
}
