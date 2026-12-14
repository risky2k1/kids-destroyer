'use client';

import { Button } from '@/themes/neobrutal/ui/button';

export function PlaceFormAside({ pending }: { pending: boolean }) {
  return (
    <div className="flex flex-col gap-2 lg:sticky lg:top-3">
      <Button type="submit" name="intent" value="edit" disabled={pending} className="w-full">
        Lưu
      </Button>
      <Button
        type="submit"
        name="intent"
        value="index"
        variant="neutral"
        disabled={pending}
        className="w-full"
      >
        Lưu và thoát
      </Button>
      <Button
        type="submit"
        name="intent"
        value="new"
        variant="neutral"
        disabled={pending}
        className="w-full"
      >
        Lưu và tạo mới
      </Button>
    </div>
  );
}
