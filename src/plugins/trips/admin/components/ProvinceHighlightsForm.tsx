'use client';

import { useActionToast } from '@/core/ui/useActionToast';
import type { Province } from '@/plugins/trips/shared';
import { Button } from '@/themes/neobrutal/ui/button';
import { Textarea } from '@/themes/neobrutal/ui/textarea';
import { saveProvinceHighlights } from '../actions';

export function ProvinceHighlightsForm({ province }: { province: Province }) {
  const [, formAction, saving] = useActionToast(saveProvinceHighlights, 'Đã lưu');
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="code" value={province.code} />
      <Textarea
        name="highlights"
        defaultValue={province.highlights ?? ''}
        maxLength={1000}
        rows={3}
        aria-label={`Điểm nổi bật của ${province.name}`}
        placeholder="Điểm nổi bật…"
        className="w-full"
      />
      <Button type="submit" variant="neutral" disabled={saving} className="h-11 self-end">
        Lưu
      </Button>
    </form>
  );
}
