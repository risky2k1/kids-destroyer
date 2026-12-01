'use client';

import { Trash2 } from 'lucide-react';
import { DIFFICULTIES, type Difficulty } from '@/plugins/kids-learning/question-bank';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import type { AutoPickRule } from '../lib/wizard';

type Option = { id: string; name: string };

export type RuleAvailability =
  { status: 'loading' } | { status: 'ready'; count: number } | { status: 'error'; error: string };

/** Single rule editor row inside Step 2A auto-pick builder. */
export function AutoPickRuleRow({
  rule,
  index,
  topics,
  types,
  availability,
  canRemove,
  onChange,
  onRemove,
  onRetry,
}: {
  rule: AutoPickRule;
  index: number;
  topics: Option[];
  types: Option[];
  availability: RuleAvailability;
  canRemove: boolean;
  onChange: (patch: Partial<AutoPickRule>) => void;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const insufficient = availability.status === 'ready' && rule.count > availability.count;
  const invalidCount = !Number.isInteger(rule.count) || rule.count < 1 || rule.count > 50;
  const invalidPoints = !Number.isFinite(rule.points) || rule.points <= 0;

  return (
    <div className="grid items-end gap-2 rounded-base border-2 border-border/20 bg-background p-3 md:grid-cols-[1.2fr_1fr_0.9fr_5.5rem_5.5rem_auto_auto]">
      <div className="flex flex-col gap-1">
        <Label htmlFor={`rule-topic-${rule.id}`} className="text-xs">
          Chủ đề ({index + 1})
        </Label>
        <NativeSelect
          id={`rule-topic-${rule.id}`}
          value={rule.topicId ?? ''}
          className="h-8 py-0 text-xs"
          onChange={(event) => onChange({ topicId: event.target.value || null })}
        >
          <option value="">Tất cả chủ đề</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor={`rule-type-${rule.id}`} className="text-xs">
          Dạng
        </Label>
        <NativeSelect
          id={`rule-type-${rule.id}`}
          value={rule.type ?? ''}
          className="h-8 py-0 text-xs"
          onChange={(event) => onChange({ type: event.target.value || null })}
        >
          <option value="">Tất cả dạng</option>
          {types.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor={`rule-diff-${rule.id}`} className="text-xs">
          Độ khó
        </Label>
        <NativeSelect
          id={`rule-diff-${rule.id}`}
          value={rule.difficulty ?? ''}
          className="h-8 py-0 text-xs"
          onChange={(event) =>
            onChange({ difficulty: (event.target.value || null) as Difficulty | null })
          }
        >
          <option value="">Tất cả độ khó</option>
          {DIFFICULTIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor={`rule-count-${rule.id}`} className="text-xs">
          Số lượng
        </Label>
        <Input
          id={`rule-count-${rule.id}`}
          type="number"
          min={1}
          max={50}
          step={1}
          aria-invalid={invalidCount}
          value={rule.count === 0 ? '' : rule.count}
          className={`h-8 text-xs ${invalidCount ? 'border-red-600' : ''}`}
          onChange={(event) => {
            const raw = event.target.value;
            if (raw === '') {
              onChange({ count: 0 });
              return;
            }
            const parsed = Number.parseInt(raw, 10);
            if (Number.isFinite(parsed)) onChange({ count: parsed });
          }}
        />
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor={`rule-points-${rule.id}`} className="text-xs">
          Điểm/câu
        </Label>
        <Input
          id={`rule-points-${rule.id}`}
          type="number"
          min={0.5}
          step={0.5}
          aria-invalid={invalidPoints}
          value={rule.points === 0 ? '' : rule.points}
          className={`h-8 text-xs ${invalidPoints ? 'border-red-600' : ''}`}
          onChange={(event) => {
            const raw = event.target.value;
            if (raw === '') {
              onChange({ points: 0 });
              return;
            }
            const parsed = Number(raw);
            if (Number.isFinite(parsed)) onChange({ points: parsed });
          }}
        />
      </div>

      <div className="flex h-8 items-center gap-1.5">
        {availability.status === 'loading' ? (
          <Badge variant="neutral">Đang đếm…</Badge>
        ) : availability.status === 'error' ? (
          <>
            <Badge variant="neutral" className="border-red-600 text-red-600">
              Lỗi đếm
            </Badge>
            <Button type="button" variant="neutral" size="xs" className="h-7" onClick={onRetry}>
              Thử lại
            </Button>
          </>
        ) : insufficient ? (
          <Badge className="border-red-600 bg-red-50 text-red-700">
            Có {availability.count} câu (thiếu)
          </Badge>
        ) : (
          <Badge variant="neutral">Có {availability.count} câu</Badge>
        )}
      </div>

      <Button
        type="button"
        variant="neutral"
        size="icon-xs"
        aria-label={`Xóa dòng ${index + 1}`}
        disabled={!canRemove}
        onClick={onRemove}
      >
        <Trash2 className="size-3.5" />
      </Button>

      {availability.status === 'error' || invalidCount || invalidPoints ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-red-600 md:col-span-full">
          {availability.status === 'error' ? <span>{availability.error}</span> : null}
          {invalidCount ? <span>Số lượng phải từ 1 đến 50.</span> : null}
          {invalidPoints ? <span>Điểm/câu phải lớn hơn 0.</span> : null}
        </div>
      ) : null}
    </div>
  );
}
