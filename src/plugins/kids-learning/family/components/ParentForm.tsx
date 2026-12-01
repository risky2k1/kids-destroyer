'use client';

import { useEffect } from 'react';
import { useActionToast } from '@/core/ui/useActionToast';
import { Button } from '@/themes/neobrutal/ui/button';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { createParent, updateParent } from '../actions';

export type ParentRow = { id: string; display_name: string; email: string };

/** Create a parent account, or edit one when `parent` is given (empty password keeps it). */
export function ParentForm({
  familyId,
  parent,
  onDone,
}: {
  familyId: string;
  parent?: ParentRow;
  onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionToast(
    parent ? updateParent : createParent,
    parent ? 'Đã lưu' : 'Đã tạo tài khoản',
  );
  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);
  const p = parent?.id ?? 'new';
  return (
    <form action={formAction} className="flex flex-col gap-3 pt-1">
      <input type="hidden" name="familyId" value={familyId} />
      {parent && <input type="hidden" name="id" value={parent.id} />}
      <div className="flex flex-col gap-1">
        <Label htmlFor={`parent-name-${p}`}>Tên hiển thị</Label>
        <Input
          id={`parent-name-${p}`}
          name="displayName"
          defaultValue={parent?.display_name}
          className="h-8"
          required
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`parent-email-${p}`}>Email đăng nhập</Label>
        <Input
          id={`parent-email-${p}`}
          name="email"
          type="email"
          autoComplete="off"
          defaultValue={parent?.email}
          className="h-8"
          required
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor={`parent-password-${p}`}>
          {parent ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu (tối thiểu 8 ký tự)'}
        </Label>
        <Input
          id={`parent-password-${p}`}
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
          className="h-8"
          required={!parent}
        />
      </div>
      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {parent ? 'Lưu thay đổi' : 'Tạo tài khoản phụ huynh'}
      </Button>
    </form>
  );
}
