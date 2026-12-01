'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { useActionToast } from '@/core/ui/useActionToast';
import { difficultyLabel, type QuestionPreviewData } from '@/plugins/kids-learning/question-bank';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/themes/neobrutal/ui/dialog';
import { Input } from '@/themes/neobrutal/ui/input';
import { toast } from '@/themes/neobrutal/ui/toast';
import { getQuestionPreviewAction, saveQuiz, swapQuestionAction } from '../actions';
import type { Area } from '../lib/area';
import { move } from '../lib/order';
import { swapItemAt, type WizardItem } from '../lib/wizard';
import { QuestionPreviewBody } from './QuestionPreviewBody';

type PreviewTarget = { questionId: string; index: number } | null;
type PreviewState =
  | { status: 'loading' }
  | { status: 'ready'; data: QuestionPreviewData }
  | { status: 'error'; error: string };

const rowBtn = 'h-7 border shadow-none hover:translate-x-0 hover:translate-y-0';

/** Step 3: Reviews selected questions, reorders/swaps/scores items, and saves the quiz. */
export function QuizStepReview({
  quizId,
  area,
  title,
  subjectId,
  subjectName,
  gradeId,
  gradeName,
  items,
  locked,
  readOnly,
  onItemsChange,
  onEditInfo,
  onAddMore,
}: {
  quizId?: string;
  area: Area;
  title: string;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  items: WizardItem[];
  locked: boolean;
  readOnly: boolean;
  onItemsChange: Dispatch<SetStateAction<WizardItem[]>>;
  onEditInfo: () => void;
  onAddMore: () => void;
}) {
  const disabled = locked || readOnly;
  const [, formAction, pending] = useActionToast(saveQuiz, 'Đã lưu');
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget>(null);
  const [previewState, setPreviewState] = useState<PreviewState>({ status: 'loading' });

  useEffect(() => {
    if (!previewTarget) return;
    let cancelled = false;
    getQuestionPreviewAction(previewTarget.questionId, area)
      .then((result) => {
        if (cancelled) return;
        setPreviewState(
          result.ok
            ? { status: 'ready', data: result.preview }
            : { status: 'error', error: result.error },
        );
      })
      .catch(() => {
        if (cancelled) return;
        setPreviewState({ status: 'error', error: 'Không tải được xem trước câu hỏi, thử lại' });
      });
    return () => {
      cancelled = true;
    };
  }, [previewTarget, area]);

  async function handleSwap(item: WizardItem) {
    if (disabled || swappingId) return;
    setSwappingId(item.questionId);
    try {
      const result = await swapQuestionAction({
        subjectId,
        gradeId,
        topicId: item.topicId,
        type: item.type,
        difficulty: item.difficulty,
        excludeIds: items.map((entry) => entry.questionId),
        area,
      });
      if (!result.ok) {
        toast.add({ title: result.error, type: 'error' });
        return;
      }
      onItemsChange((current) => {
        const idx = current.findIndex((entry) => entry.questionId === item.questionId);
        return idx === -1 ? current : swapItemAt(current, idx, result.item);
      });
      toast.add({ title: 'Đã đổi câu mới', type: 'success' });
    } catch {
      toast.add({ title: 'Không thể đổi câu, vui lòng thử lại', type: 'error' });
    } finally {
      setSwappingId(null);
    }
  }

  const totalPoints = Number(items.reduce((sum, item) => sum + item.points, 0).toFixed(2));
  const hasInvalidPoints = items.some((item) => !Number.isFinite(item.points) || item.points <= 0);
  const serializedItems = JSON.stringify(
    items.map(({ questionId, points }) => ({ questionId, points })),
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4">
      {locked ? (
        <div className="rounded-base border-2 border-border bg-main/20 px-4 py-2.5 text-sm font-heading">
          Đề đã được giao. Nhân bản để sửa.
        </div>
      ) : readOnly ? (
        <div className="rounded-base border-2 border-border bg-secondary-background px-4 py-2.5 text-sm font-heading">
          Bạn chỉ xem được đề này.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-base border-2 border-border bg-secondary-background px-4 py-2.5 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading">{title.trim() || '(Chưa đặt tên)'}</span>
          <span className="text-foreground/40">·</span>
          <span>{subjectName}</span>
          <span className="text-foreground/40">·</span>
          <span>{gradeName}</span>
        </div>
        {!disabled ? (
          <Button type="button" variant="neutral" size="xs" onClick={onEditInfo}>
            Sửa thông tin
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-heading">
          Câu trong đề · {items.length} câu · Tổng {totalPoints} điểm
        </h2>
        {!disabled ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="neutral" size="sm" onClick={onAddMore}>
              + Bốc / Tìm thêm
            </Button>
            <form action={formAction}>
              {quizId ? <input type="hidden" name="id" value={quizId} /> : null}
              <input type="hidden" name="area" value={area} />
              <input type="hidden" name="title" value={title} />
              <input type="hidden" name="subjectId" value={subjectId} />
              <input type="hidden" name="gradeId" value={gradeId} />
              <input type="hidden" name="items" value={serializedItems} />
              <Button
                type="submit"
                size="sm"
                disabled={pending || items.length === 0 || !title.trim() || hasInvalidPoints}
              >
                {pending ? 'Đang lưu…' : 'Lưu đề'}
              </Button>
            </form>
          </div>
        ) : null}
      </div>

      {hasInvalidPoints ? (
        <p className="rounded-base border-2 border-red-600 bg-red-50 px-3 py-2 text-xs text-red-700">
          Điểm mỗi câu phải lớn hơn 0.
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-base border-2 border-border bg-secondary-background p-6">
          <p className="text-sm text-foreground/60">Chưa có câu nào trong đề.</p>
          {!disabled ? (
            <Button type="button" variant="neutral" size="sm" onClick={onAddMore}>
              + Bốc / Tìm thêm
            </Button>
          ) : null}
        </div>
      ) : (
        <ul className="divide-y divide-border/15 rounded-base border-2 border-border bg-secondary-background">
          {items.map((item, index) => (
            <li
              key={item.questionId}
              className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:flex-nowrap"
            >
              <span className="w-6 shrink-0 text-sm font-heading">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm" title={item.prompt}>
                {item.prompt}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <Badge variant="neutral" className="px-1.5 py-0 text-[11px]">
                  {item.typeName}
                </Badge>
                <Badge variant="neutral" className="px-1.5 py-0 text-[11px]">
                  {difficultyLabel(item.difficulty)}
                </Badge>
              </div>
              <Input
                type="number"
                step={0.5}
                min={0.5}
                aria-invalid={!Number.isFinite(item.points) || item.points <= 0}
                value={item.points === 0 ? '' : item.points}
                aria-label={`Điểm câu ${index + 1}`}
                disabled={disabled}
                className={`h-8 w-20 shrink-0 text-xs ${
                  !Number.isFinite(item.points) || item.points <= 0 ? 'border-red-600' : ''
                }`}
                onChange={(event) => {
                  const raw = event.target.value;
                  const points = raw === '' ? 0 : Number(raw);
                  if (!Number.isFinite(points) || points < 0) return;
                  onItemsChange((current) =>
                    current.map((row, i) => (i === index ? { ...row, points } : row)),
                  );
                }}
              />
              <Button
                type="button"
                variant="neutral"
                size="icon-xs"
                className={`${rowBtn} w-7`}
                aria-label={`Xem trước câu ${index + 1}`}
                onClick={() => {
                  setPreviewState({ status: 'loading' });
                  setPreviewTarget({ questionId: item.questionId, index });
                }}
              >
                <Eye className="size-3.5" />
              </Button>
              {!disabled ? (
                <>
                  <Button
                    type="button"
                    variant="neutral"
                    size="xs"
                    className={rowBtn}
                    disabled={swappingId !== null}
                    onClick={() => handleSwap(item)}
                  >
                    <RefreshCw
                      className={`size-3 ${swappingId === item.questionId ? 'animate-spin' : ''}`}
                    />
                    Đổi câu
                  </Button>
                  <Button
                    type="button"
                    variant="neutral"
                    size="xs"
                    className={rowBtn}
                    disabled={index === 0}
                    onClick={() => onItemsChange((current) => move(current, index, -1))}
                  >
                    ↑
                  </Button>
                  <Button
                    type="button"
                    variant="neutral"
                    size="xs"
                    className={rowBtn}
                    disabled={index === items.length - 1}
                    onClick={() => onItemsChange((current) => move(current, index, 1))}
                  >
                    ↓
                  </Button>
                  <Button
                    type="button"
                    variant="neutral"
                    size="xs"
                    className={rowBtn}
                    onClick={() =>
                      onItemsChange((current) => current.filter((_, i) => i !== index))
                    }
                  >
                    Bỏ
                  </Button>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={previewTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewTarget(null);
        }}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {previewTarget ? `Xem trước câu ${previewTarget.index + 1}` : 'Xem trước'}
            </DialogTitle>
          </DialogHeader>
          {previewState.status === 'loading' ? (
            <p className="text-sm text-foreground/60">Đang tải…</p>
          ) : previewState.status === 'error' ? (
            <p className="text-sm text-red-600">{previewState.error}</p>
          ) : (
            <div className="flex flex-col gap-3">
              <QuestionPreviewBody question={previewState.data} index={previewTarget?.index} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
