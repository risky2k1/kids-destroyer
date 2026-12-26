'use client';

import { useState } from 'react';
import { saveLead } from '../actions';
import { useSave } from '../hooks/useSave';
import type { StoryPageItem } from '../lib/types';
import { SaveButtons } from './SaveButtons';

function LeadForm({ item, onClose }: { item: StoryPageItem; onClose: () => void }) {
  const { onSubmit, pending, error } = useSave(saveLead, onClose);
  const { trip } = item;
  return (
    <form onSubmit={onSubmit} className="story-form">
      <input type="hidden" name="tripId" value={trip.id} />
      <textarea
        name="lead"
        aria-label={`Lời dẫn của ${trip.title}`}
        defaultValue={trip.lead ?? ''}
        maxLength={120}
        rows={2}
        autoFocus
        readOnly={pending}
        placeholder={trip.lead ? 'Để trống thì tự sinh' : (item.lead ?? 'Rồi một hôm…')}
      />
      <SaveButtons pending={pending} error={error} onCancel={onClose} />
    </form>
  );
}

/** The narrator's line before an entry. Members tap it to change it. */
export function StoryLead({ item, canEdit }: { item: StoryPageItem; canEdit: boolean }) {
  // null until first opened: closing puts the focus back, loading the page does not take it.
  const [editing, setEditing] = useState<boolean | null>(null);
  if (!canEdit) return item.lead && <p className="story-lead">{item.lead}</p>;
  if (editing) return <LeadForm item={item} onClose={() => setEditing(false)} />;
  return (
    <button
      type="button"
      className={item.lead ? 'story-lead' : 'story-link'}
      title={item.lead ? 'Sửa lời dẫn' : undefined}
      autoFocus={editing === false}
      onClick={() => setEditing(true)}
    >
      {item.lead ?? 'Thêm lời dẫn'}
    </button>
  );
}
