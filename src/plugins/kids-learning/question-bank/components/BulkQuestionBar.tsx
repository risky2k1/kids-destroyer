'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, X } from 'lucide-react';
import { initialActionState } from '@/core/actions';
import { Button } from '@/themes/neobrutal/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/themes/neobrutal/ui/dialog';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import { toast } from '@/themes/neobrutal/ui/toast';
import { bulkUpdateQuestionsAction } from '../actions';
import { summarizeBulkResult } from '../lib/bulk';
import { DIFFICULTIES, type Difficulty } from '../lib/difficulty';
import type { QuestionSummary } from '../lib/questionRow';

type Option = { id: string; name: string };

type TopicOption = {
  id: string;
  name: string;
  subjectId: string;
  gradeId: string;
};

const CLEAR_TOPIC = '__none__';
const MAX_BULK = 50;

function formatTopicLabel(
  topic: TopicOption,
  uniformSubjectGrade: boolean,
  subjectNames: Map<string, string>,
  gradeNames: Map<string, string>,
): string {
  if (uniformSubjectGrade) return topic.name;
  const parts = [subjectNames.get(topic.subjectId), gradeNames.get(topic.gradeId)].filter(Boolean);
  return parts.length > 0 ? `${topic.name} (${parts.join(' · ')})` : topic.name;
}

export function BulkQuestionBar({
  selectedRows,
  topics,
  subjects = [],
  grades = [],
  area = 'admin',
  onClear,
}: {
  selectedRows: QuestionSummary[];
  topics: TopicOption[];
  subjects?: Option[];
  grades?: Option[];
  area?: 'admin' | 'parent';
  onClear: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [difficulty, setDifficulty] = useState<'' | Difficulty>('');
  const [topicChoice, setTopicChoice] = useState('');
  const [archiveOpen, setArchiveOpen] = useState(false);

  const selectedIds = selectedRows.map((row) => row.id);
  const overLimit = selectedIds.length > MAX_BULK;

  const firstRow = selectedRows[0];
  const uniformSubjectGrade =
    Boolean(firstRow) &&
    selectedRows.every(
      (row) => row.subjectId === firstRow.subjectId && row.gradeId === firstRow.gradeId,
    );
  const availableTopics = uniformSubjectGrade
    ? topics.filter(
        (topic) => topic.subjectId === firstRow.subjectId && topic.gradeId === firstRow.gradeId,
      )
    : topics;

  const subjectNames = new Map(subjects.map((item) => [item.id, item.name]));
  const gradeNames = new Map(grades.map((item) => [item.id, item.name]));
  for (const row of selectedRows) {
    if (!subjectNames.has(row.subjectId) && row.subjectName) {
      subjectNames.set(row.subjectId, row.subjectName);
    }
    if (!gradeNames.has(row.gradeId) && row.gradeName) {
      gradeNames.set(row.gradeId, row.gradeName);
    }
  }

  const effectiveTopicChoice =
    topicChoice === CLEAR_TOPIC || availableTopics.some((t) => t.id === topicChoice)
      ? topicChoice
      : '';

  function makeFormData(op: 'difficulty' | 'topic' | 'archive') {
    const fd = new FormData();
    fd.set('op', op);
    fd.set('area', area);
    fd.set('ids', JSON.stringify(selectedIds));
    return fd;
  }

  function submitBulk(fd: FormData, onSuccess?: () => void) {
    startTransition(async () => {
      try {
        const res = await bulkUpdateQuestionsAction(initialActionState, fd);
        if (!res.ok) {
          toast.add({ title: res.error ?? 'Có lỗi, thử lại', type: 'error' });
          return;
        }
        const updated = res.updated ?? 0;
        const skipped = res.skipped ?? 0;
        toast.add({
          title: summarizeBulkResult(updated, skipped),
          type: updated === 0 ? 'warning' : 'success',
        });
        onSuccess?.();
        if (updated > 0) {
          onClear();
          router.refresh();
        }
      } catch {
        toast.add({ title: 'Có lỗi, thử lại', type: 'error' });
      }
    });
  }

  function handleDifficultyApply() {
    if (!difficulty || overLimit) return;
    const fd = makeFormData('difficulty');
    fd.set('difficulty', difficulty);
    submitBulk(fd, () => setDifficulty(''));
  }

  function handleTopicApply() {
    if (!effectiveTopicChoice || overLimit) return;
    const fd = makeFormData('topic');
    fd.set('topicId', effectiveTopicChoice === CLEAR_TOPIC ? '' : effectiveTopicChoice);
    submitBulk(fd, () => setTopicChoice(''));
  }

  function handleArchiveConfirm() {
    if (overLimit) return;
    const fd = makeFormData('archive');
    submitBulk(fd, () => setArchiveOpen(false));
  }

  return (
    <div
      role="region"
      aria-label="Thao tác hàng loạt"
      className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/15 bg-main/15 px-3 py-2 text-xs"
    >
      <span className="font-heading text-foreground">Đã chọn {selectedIds.length} câu</span>
      <Button
        type="button"
        variant="neutral"
        size="xs"
        className="h-7 px-2"
        disabled={isPending}
        onClick={onClear}
      >
        <X className="size-3" />
        Bỏ chọn
      </Button>

      {overLimit && (
        <span className="text-foreground/70">Tối đa {MAX_BULK} câu mỗi lần thao tác.</span>
      )}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1.5">
          <NativeSelect
            aria-label="Chọn độ khó hàng loạt"
            value={difficulty}
            disabled={isPending || overLimit}
            className="h-7 w-32 py-0 text-xs"
            onChange={(event) => setDifficulty(event.target.value as '' | Difficulty)}
          >
            <option value="">Độ khó...</option>
            {DIFFICULTIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </NativeSelect>
          <Button
            type="button"
            variant="neutral"
            size="xs"
            className="h-7"
            disabled={isPending || overLimit || !difficulty}
            onClick={handleDifficultyApply}
          >
            Đổi độ khó
          </Button>
        </div>

        <div className="inline-flex items-center gap-1.5">
          <NativeSelect
            aria-label="Chọn chủ đề hàng loạt"
            value={effectiveTopicChoice}
            disabled={isPending || overLimit}
            className="h-7 w-48 py-0 text-xs"
            onChange={(event) => setTopicChoice(event.target.value)}
          >
            <option value="">Chủ đề...</option>
            <option value={CLEAR_TOPIC}>Không gắn chủ đề</option>
            {availableTopics.map((item) => (
              <option key={item.id} value={item.id}>
                {formatTopicLabel(item, uniformSubjectGrade, subjectNames, gradeNames)}
              </option>
            ))}
          </NativeSelect>
          <Button
            type="button"
            variant="neutral"
            size="xs"
            className="h-7"
            disabled={isPending || overLimit || !effectiveTopicChoice}
            onClick={handleTopicApply}
          >
            Đổi chủ đề
          </Button>
        </div>

        <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
          <DialogTrigger
            render={
              <Button
                type="button"
                variant="neutral"
                size="xs"
                className="h-7"
                disabled={isPending || overLimit}
              />
            }
          >
            <Trash2 className="size-3.5" />
            Lưu trữ
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Lưu trữ {selectedIds.length} câu đã chọn?</DialogTitle>
              <DialogDescription>
                Các câu hợp lệ chưa được giao sẽ ẩn khỏi ngân hàng câu hỏi. Câu đang khóa hoặc thuộc
                người khác sẽ được bỏ qua.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="neutral" disabled={isPending} />}>
                Thôi
              </DialogClose>
              <Button type="button" disabled={isPending} onClick={handleArchiveConfirm}>
                Lưu trữ
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {!uniformSubjectGrade && (
        <p className="w-full text-[11px] text-foreground/75">
          Đang chọn nhiều môn/lớp: các câu khác môn/lớp của chủ đề sẽ được bỏ qua.
        </p>
      )}
    </div>
  );
}
