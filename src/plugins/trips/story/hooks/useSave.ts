'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import { initialActionState, type ActionState } from '@/core/actions';

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

const OFFLINE = 'Chưa gửi được. Kiểm tra mạng rồi thử lại nhé.';

/** Sends a form by hand: nothing typed is lost when the action or the network fails. */
export function useSave(action: Action, onSaved?: () => void) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = useRef(false); // `pending` is one render late for a double tap

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const fd = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      let result: ActionState;
      try {
        result = await action(initialActionState, fd);
      } catch {
        result = { ok: false, error: OFFLINE };
      }
      busy.current = false;
      startTransition(() => {
        if (result.ok) onSaved?.();
        else setError(result.error ?? OFFLINE);
      });
    });
  }

  return { onSubmit, pending, error };
}
