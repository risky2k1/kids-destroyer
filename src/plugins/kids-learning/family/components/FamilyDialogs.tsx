'use client';

import { useState, type ReactElement } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/themes/neobrutal/ui/dialog';
import type { FamilyDetail } from '../queries';
import { KidForm } from './KidForm';
import { ParentForm, type ParentRow } from './ParentForm';

/** Create (no `parent`) or edit a parent account in a dialog. */
export function ParentDialog({
  familyId,
  parent,
  children,
}: {
  familyId: string;
  parent?: ParentRow;
  children: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={children} />
      <DialogContent>
        <DialogTitle>{parent ? `Sửa ${parent.display_name}` : 'Thêm phụ huynh'}</DialogTitle>
        <ParentForm familyId={familyId} parent={parent} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function NewKidDialog({
  familyId,
  grades,
  children,
}: {
  familyId: string;
  grades: FamilyDetail['grades'];
  children: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={children} />
      <DialogContent>
        <DialogTitle>Thêm bé</DialogTitle>
        <KidForm familyId={familyId} grades={grades} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
