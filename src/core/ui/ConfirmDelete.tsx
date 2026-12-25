'use client';

import { useState } from 'react';
import type { ActionState } from '@/core/actions';
import { Button } from '@/core/kit/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/core/kit/ui/dialog';
import { Trash2 } from 'lucide-react';
import { useActionToast } from './useActionToast';

type Props = {
  id: string;
  label: string;
  /** Extra consequence, shown under the title. */
  note?: string;
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
};

/** Delete button with a confirmation dialog; posts `id` to the action. */
export function ConfirmDelete({ id, label, note, action }: Props) {
  const [open, setOpen] = useState(false);
  const [, formAction, pending] = useActionToast(action, 'Đã xóa');
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            title="Xóa"
            aria-label={`Xóa ${label}`}
            className="inline-flex size-7 items-center justify-center rounded-base text-foreground/50 hover:bg-foreground/5 hover:text-foreground focus-visible:opacity-100 md:opacity-0 md:group-hover/row:opacity-100"
          />
        }
      >
        <Trash2 className="size-3.5" />
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Xóa “{label}”?</DialogTitle>
        {note && <p className="text-sm">{note}</p>}
        <form action={formAction} onSubmit={() => setOpen(false)}>
          <input type="hidden" name="id" value={id} />
          <DialogFooter className="gap-2">
            <DialogClose render={<Button type="button" variant="neutral" />}>Thôi</DialogClose>
            <Button type="submit" disabled={pending}>
              Xóa
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
