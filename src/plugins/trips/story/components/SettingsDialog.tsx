'use client';

import { useState } from 'react';
import { Button } from '@/core/kit/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/core/kit/ui/dialog';
import { Input } from '@/core/kit/ui/input';
import { Label } from '@/core/kit/ui/label';
import { saveStorySettings } from '../actions';
import { useSave } from '../hooks/useSave';

type Values = { name: string; startedOn: string; today: string };

function SettingsForm({ name, startedOn, today, onClose }: Values & { onClose: () => void }) {
  const { onSubmit, pending, error } = useSave(saveStorySettings, onClose);
  const [shown] = useState(startedOn); // the field keeps this value when the page refreshes
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="story-name">Tên của bạn</Label>
        <Input
          id="story-name"
          name="name"
          defaultValue={name}
          maxLength={30}
          required
          className="h-11"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="story-start">Ngày bắt đầu</Label>
        <Input
          id="story-start"
          type="date"
          name="startedOn"
          defaultValue={startedOn}
          max={today}
          required
          className="h-11"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger-ink">
          {error}
        </p>
      )}
      <input type="hidden" name="startedOnWas" value={shown} />
      <Button type="submit" disabled={pending} className="h-11">
        {pending ? 'Đang gửi…' : 'Lưu'}
      </Button>
    </form>
  );
}

export function SettingsDialog(values: Values) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<button type="button" className="story-button" />}>
        Cài đặt
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Cài đặt</DialogTitle>
        <SettingsForm {...values} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
