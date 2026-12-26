'use client';

import { useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { deleteNote } from '../actions';
import { useSave } from '../hooks/useSave';
import type { StoryNote, StoryPerson } from '../lib/types';
import { NoteForm } from './NoteForm';
import { SaveButtons } from './SaveButtons';

function DeleteForm({
  id,
  onClose,
  onDeleted,
}: {
  id: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { onSubmit, pending, error } = useSave(deleteNote, onDeleted);
  return (
    <form onSubmit={onSubmit} className="story-form" aria-label="Xóa lời nhắn này?">
      <input type="hidden" name="id" value={id} />
      <p>Xóa lời nhắn này?</p>
      <SaveButtons pending={pending} error={error} label="Xóa" onCancel={onClose} focusCancel />
    </form>
  );
}

function Note({
  tripId,
  note,
  author,
  mine,
  onDeleted,
}: {
  tripId: string;
  note: StoryNote;
  author?: StoryPerson;
  mine: boolean;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<'read' | 'edit' | 'delete'>('read');
  // The button that opened the form gets the focus back when it closes.
  const [last, setLast] = useState<'edit' | 'delete' | null>(null);
  const open = (next: 'edit' | 'delete') => {
    setMode(next);
    setLast(next);
  };
  const close = () => setMode('read');
  if (mode === 'edit')
    return (
      <li>
        <NoteForm tripId={tripId} note={note} onClose={close} />
      </li>
    );
  return (
    <li className="story-note" data-ink={author?.ink}>
      <p className="story-note-body">{note.body}</p>
      <div className="story-note-foot">
        {author && <span>{author.name}</span>}
        {mine && mode === 'read' && (
          <>
            <button
              type="button"
              aria-label="Sửa lời nhắn"
              autoFocus={last === 'edit'}
              onClick={() => open('edit')}
            >
              <Pencil aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Xóa lời nhắn"
              autoFocus={last === 'delete'}
              onClick={() => open('delete')}
            >
              <Trash2 aria-hidden />
            </button>
          </>
        )}
      </div>
      {mode === 'delete' && <DeleteForm id={note.id} onClose={close} onDeleted={onDeleted} />}
    </li>
  );
}

export function StoryNotes({
  tripId,
  notes,
  people,
  writer,
}: {
  tripId: string;
  notes: StoryNote[];
  people: StoryPerson[];
  /** The member looking at the page; null for a reader. */
  writer: StoryPerson | null;
}) {
  const [writing, setWriting] = useState<boolean | null>(null); // null until first opened
  const write = useRef<HTMLButtonElement>(null);
  return (
    <>
      {notes.length > 0 && (
        <ul className="story-notes">
          {notes.map((note) => (
            <Note
              key={note.id}
              tripId={tripId}
              note={note}
              author={people.find((p) => p.userId === note.authorId)}
              mine={note.authorId === writer?.userId}
              onDeleted={() => write.current?.focus()}
            />
          ))}
        </ul>
      )}
      {writer &&
        (writing ? (
          <NoteForm tripId={tripId} onClose={() => setWriting(false)} />
        ) : (
          <button
            ref={write}
            type="button"
            className="story-link"
            autoFocus={writing === false}
            onClick={() => setWriting(true)}
          >
            Viết thêm
          </button>
        ))}
    </>
  );
}
