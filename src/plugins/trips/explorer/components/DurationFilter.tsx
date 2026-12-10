'use client';

import { DURATION_PRESETS } from '@/plugins/trips/shared';
import { Button } from '@/themes/neobrutal/ui/button';

export function DurationFilter({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (key: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {DURATION_PRESETS.map((p) => (
        <Button
          key={p.key}
          type="button"
          size="sm"
          variant={value === p.key ? 'default' : 'neutral'}
          aria-pressed={value === p.key}
          className="h-11"
          onClick={() => onChange(value === p.key ? null : p.key)}
        >
          {p.label}
        </Button>
      ))}
    </div>
  );
}
