'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { useActionToast } from '@/core/ui/useActionToast';
import { AssignDialog, type AssignableKid } from '@/plugins/kids-learning/assignment/client';
import {
  difficultyLabel,
  difficultyTone,
  parseDifficulty,
} from '@/plugins/kids-learning/question-bank';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';
import { toast } from '@/themes/neobrutal/ui/toast';
import { previewDraftQuizAction, saveQuiz, swapQuestionAction } from '../actions';
import type { Area } from '../lib/area';
import { move } from '../lib/order';
import { swapItemAt, type WizardItem } from '../lib/wizard';
import { QuizPreview } from './QuizPreview';

const rowBtn = 'h-7 border shadow-none hover:translate-x-0 hover:translate-y-0';

/** Step 3: Reviews selected questions, reorders/swaps/scores items, and saves the quiz. */
export function QuizStepReview({
  quizId,
  dirty,
  area,
  title,
  subjectId,
  subjectName,
  gradeId,
  gradeName,
  subjects,
  grades,
  kids,
  items,
  locked,
  readOnly,
  onItemsChange,
  onEditInfo,
  onAddMore,
}: {
  quizId?: string;
  dirty: boolean;
  area: Area;
  title: string;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  subjects: { id: string; name: string }[];
  grades: { id: string; name: string }[];
  kids: AssignableKid[];
  items: WizardItem[];
  locked: boolean;
  readOnly: boolean;
  onItemsChange: Dispatch<SetStateAction<WizardItem[]>>;
  onEditInfo: () => void;
  onAddMore: () => void;
}) {
  const disabled = locked || readOnly;
  const canAssign = Boolean(quizId) && !dirty && !readOnly;
  const unsaved = !readOnly && (!quizId || dirty);
  const [, formAction, pending] = useActionToast(saveQuiz, 'Đã lưu');
  const [swappingId, setSwappingId] = useState<string | null>(null);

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

  const serializedItems = JSON.stringify(items.map(({ questionId }) => ({ questionId })));
  const previewTitle = title.trim() || 'Xem trước đề';
  const previewTrigger = (
    <Button type="button" variant="neutral" size="sm" disabled={items.length === 0}>
      <Eye />
      Xem trước cả đề
    </Button>
  );
  const wholePreview =
    items.length === 0 ? (
      previewTrigger
    ) : quizId && (!dirty || disabled) ? (
      <QuizPreview quizId={quizId} title={previewTitle} trigger={previewTrigger} />
    ) : (
      <QuizPreview
        title={previewTitle}
        load={() =>
          previewDraftQuizAction({
            questionIds: items.map((item) => item.questionId),
            quizId,
            area,
          })
        }
        trigger={previewTrigger}
      />
    );

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-4 p-4">
      {locked ? (
        <div className="shrink-0 rounded-base border-2 border-border bg-main/20 px-4 py-2.5 text-sm font-heading">
          Đề đã được giao. Nhân bản để sửa.
        </div>
      ) : readOnly ? (
        <div className="shrink-0 rounded-base border-2 border-border bg-secondary-background px-4 py-2.5 text-sm font-heading">
          Bạn chỉ xem được đề này.
        </div>
      ) : null}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-base border-2 border-border bg-secondary-background px-4 py-2.5 text-sm">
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

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-heading">Câu trong đề · {items.length} câu · thang điểm 10</h2>
        <div className="flex flex-wrap items-center gap-2">
          {!disabled ? (
            <Button type="button" variant="neutral" size="sm" onClick={onAddMore}>
              + Bốc / Tìm thêm
            </Button>
          ) : null}
          {wholePreview}
          {!disabled ? (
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
                disabled={pending || items.length === 0 || !title.trim()}
              >
                {pending ? 'Đang lưu…' : 'Lưu đề'}
              </Button>
            </form>
          ) : null}
          {canAssign && quizId ? (
            <AssignDialog
              kids={kids}
              subjects={subjects}
              grades={grades}
              preset={{ quizId, title, subjectId, gradeId }}
              trigger={
                <Button type="button" variant="neutral" size="sm">
                  Giao bài
                </Button>
              }
            />
          ) : (
            <Button
              type="button"
              variant="neutral"
              size="sm"
              disabled
              title={unsaved ? 'Lưu đề trước khi giao' : undefined}
            >
              Giao bài
            </Button>
          )}
          {unsaved ? (
            <span className="text-xs text-foreground/60">Lưu đề trước khi giao</span>
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex shrink-0 flex-col items-start gap-3 rounded-base border-2 border-border bg-secondary-background p-6">
          <p className="text-sm text-foreground/60">Chưa có câu nào trong đề.</p>
          {!disabled ? (
            <Button type="button" variant="neutral" size="sm" onClick={onAddMore}>
              + Bốc / Tìm thêm
            </Button>
          ) : null}
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-border/15 overflow-auto rounded-base border-2 border-border bg-secondary-background">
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
                <Badge variant="muted" className="px-1.5 py-0 text-[11px]">
                  {item.typeName}
                </Badge>
                <Badge
                  variant={difficultyTone(parseDifficulty(item.difficulty))}
                  className="px-1.5 py-0 text-[11px]"
                >
                  {difficultyLabel(item.difficulty)}
                </Badge>
              </div>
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
    </div>
  );
}
