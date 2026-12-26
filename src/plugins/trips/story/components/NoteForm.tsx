'use client';

import { saveNote } from '../actions';
import { useSave } from '../hooks/useSave';
import type { StoryNote } from '../lib/types';
import { SaveButtons } from './SaveButtons';

/** Writes a new note, or changes `note`. */
export function NoteForm({
  tripId,
  note,
  onClose,
}: {
  tripId: string;
  note?: StoryNote;
  onClose: () => void;
}) {
  const { onSubmit, pending, error } = useSave(saveNote, onClose);
  return (
    <form onSubmit={onSubmit} className="story-form">
      <input type="hidden" name="tripId" value={tripId} />
      {note && <input type="hidden" name="id" value={note.id} />}
      <textarea
        name="body"
        aria-label="Lời nhắn"
        defaultValue={note?.body}
        maxLength={200}
        rows={3}
        required
        autoFocus
        readOnly={pending}
        placeholder="Viết gì đó…"
      />
      <SaveButtons pending={pending} error={error} onCancel={onClose} />
    </form>
  );
}
