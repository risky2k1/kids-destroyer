'use client';

import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Eye, Search } from 'lucide-react';
import { useActionToast } from '@/core/ui/useActionToast';
import { QuizPreview } from '@/plugins/kids-learning/quiz';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';
import { DateTimePicker } from '@/themes/neobrutal/ui/date-time-picker';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/themes/neobrutal/ui/dialog';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { MultiSelect } from '@/themes/neobrutal/ui/multi-select';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import { assign } from '../actions';
import { searchAssignableQuizzesAction } from '../dialogActions';
import { gradeIdsForKids, gradeMismatches, nextGradeFilter } from '../lib/kidFirst';
import type { AssignableQuiz } from '../lib/quizSearch';
import type { AssignableKid } from '../queries';

export type AssignDialogPreset = {
  quizId: string;
  title: string;
  subjectId: string;
  gradeId: string;
};

type Props = {
  trigger: ReactElement;
  kids: AssignableKid[];
  subjects: { id: string; name: string }[];
  grades: { id: string; name: string }[];
  preset?: AssignDialogPreset;
};

const AUTO_GRADES_VALUE = '__auto__';

/** Kid-first dialog for assigning a quiz to one or more kids with grade/subject filtering. */
export function AssignDialog({ trigger, kids, subjects, grades, preset }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);

  const [selectedKidIds, setSelectedKidIds] = useState<string[]>([]);
  const [choosingFromList, setChoosingFromList] = useState(!preset);
  const [subjectId, setSubjectId] = useState(preset?.subjectId ?? '');
  const [gradeFilter, setGradeFilter] = useState<{ gradeIds: string[]; touched: boolean }>(() =>
    preset ? { gradeIds: [preset.gradeId], touched: true } : { gradeIds: [], touched: false },
  );
  const [searchText, setSearchText] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);

  const [selectedQuiz, setSelectedQuiz] = useState<{
    id: string;
    title: string;
    gradeId: string;
  } | null>(preset ? { id: preset.quizId, title: preset.title, gradeId: preset.gradeId } : null);

  const [listState, setListState] = useState<{
    loading: boolean;
    error: string | null;
    rows: AssignableQuiz[];
    total: number;
    page: number;
    totalPages: number;
  }>({
    loading: false,
    error: null,
    rows: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });

  const [state, formAction, pending] = useActionToast(
    assign,
    `Đã giao cho ${selectedKidIds.length} bé`,
  );
  const seenState = useRef(state);

  function resetDialogState() {
    setSelectedKidIds([]);
    setChoosingFromList(!preset);
    setSubjectId(preset?.subjectId ?? '');
    setGradeFilter(
      preset ? { gradeIds: [preset.gradeId], touched: true } : { gradeIds: [], touched: false },
    );
    setSearchText('');
    setDebouncedQ('');
    setPage(1);
    setSelectedQuiz(
      preset ? { id: preset.quizId, title: preset.title, gradeId: preset.gradeId } : null,
    );
    formRef.current?.reset();
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      resetDialogState();
    }
  }

  useEffect(() => {
    if (state === seenState.current) return;
    seenState.current = state;
    if (state.ok) {
      setOpen(false);
      resetDialogState();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const autoGradeIds = useMemo(
    () => gradeIdsForKids(kids, selectedKidIds),
    [kids, selectedKidIds],
  );

  function handleKidsChange(nextIds: string[]) {
    setSelectedKidIds(nextIds);
    const nextAuto = gradeIdsForKids(kids, nextIds);
    const nextGrades = nextGradeFilter(gradeFilter, nextAuto);
    if (!gradeFilter.touched) {
      setGradeFilter({ gradeIds: nextGrades, touched: false });
      setPage(1);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchText.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const effectiveGradeIds = gradeFilter.gradeIds;
  const gradeFilterKey = effectiveGradeIds.join(',');

  useEffect(() => {
    if (!open || !choosingFromList) return;
    let cancelled = false;
    setListState((prev) => ({ ...prev, loading: true, error: null }));

    searchAssignableQuizzesAction({
      subjectId: subjectId || undefined,
      gradeIds: effectiveGradeIds,
      q: debouncedQ,
      page,
    })
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setListState((prev) => ({ ...prev, loading: false, error: res.error }));
          return;
        }
        setListState({
          loading: false,
          error: null,
          rows: res.rows,
          total: res.total,
          page: res.page,
          totalPages: Math.max(1, res.totalPages),
        });
      })
      .catch(() => {
        if (cancelled) return;
        setListState((prev) => ({
          ...prev,
          loading: false,
          error: 'Không tải được danh sách đề, thử lại',
        }));
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, choosingFromList, subjectId, gradeFilterKey, debouncedQ, page]);

  const kidOptions = useMemo(
    () =>
      kids.map((k) => ({
        value: k.id,
        label: `${k.avatar} ${k.name} (${k.gradeName})`,
        description: k.familyName || undefined,
        searchText: `${k.name} ${k.gradeName} ${k.familyName}`,
      })),
    [kids],
  );

  const gradeSelectValue = useMemo(() => {
    if (effectiveGradeIds.length === 0) return '';
    if (effectiveGradeIds.length === 1) return effectiveGradeIds[0];
    if (autoGradeIds.length >= 2) return AUTO_GRADES_VALUE;
    return '';
  }, [effectiveGradeIds, autoGradeIds.length]);

  function handleGradeSelectChange(val: string) {
    if (val === '') {
      setGradeFilter({ gradeIds: [], touched: true });
    } else if (val === AUTO_GRADES_VALUE) {
      setGradeFilter({ gradeIds: autoGradeIds, touched: true });
    } else {
      setGradeFilter({ gradeIds: [val], touched: true });
    }
    setPage(1);
  }

  const activeQuiz = useMemo(
    () =>
      !choosingFromList && preset
        ? { id: preset.quizId, title: preset.title, gradeId: preset.gradeId }
        : selectedQuiz,
    [choosingFromList, preset, selectedQuiz],
  );

  const mismatches = useMemo(() => {
    if (!activeQuiz || selectedKidIds.length === 0) return [];
    return gradeMismatches(kids, selectedKidIds, activeQuiz.gradeId);
  }, [kids, selectedKidIds, activeQuiz]);

  const presetSubjectName = preset
    ? subjects.find((s) => s.id === preset.subjectId)?.name
    : undefined;
  const presetGradeName = preset
    ? grades.find((g) => g.id === preset.gradeId)?.name
    : undefined;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader className="shrink-0">
          <DialogTitle>Giao bài</DialogTitle>
        </DialogHeader>

        <form ref={formRef} action={formAction} className="flex min-h-0 flex-1 flex-col gap-4">
          {/* Step 1: Kids */}
          <div className="flex shrink-0 flex-col gap-1.5">
            <Label className="font-heading text-sm">1. Bé</Label>
            {kids.length === 0 ? (
              <p className="text-xs text-foreground/60">Chưa có bé nào để giao bài.</p>
            ) : (
              <MultiSelect
                options={kidOptions}
                value={selectedKidIds}
                onChange={handleKidsChange}
                placeholder="Chọn bé để giao bài…"
                searchPlaceholder="Tìm theo tên bé hoặc lớp…"
                emptyText="Không tìm thấy bé nào."
                itemLabel="bé"
              />
            )}
          </div>

          {/* Step 2: Quiz */}
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <Label className="shrink-0 font-heading text-sm">2. Đề</Label>

            {!choosingFromList && preset ? (
              <div className="flex items-center justify-between gap-3 rounded-base border-2 border-border bg-secondary-background p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-sm">{preset.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {presetSubjectName ? <Badge variant="muted">{presetSubjectName}</Badge> : null}
                    {presetGradeName ? <Badge variant="muted">{presetGradeName}</Badge> : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <QuizPreview
                    quizId={preset.quizId}
                    title={preset.title}
                    trigger={
                      <Button
                        type="button"
                        variant="neutral"
                        size="icon"
                        aria-label="Xem trước"
                        className="size-8"
                      >
                        <Eye className="size-4" />
                      </Button>
                    }
                  />
                  <Button
                    type="button"
                    variant="neutral"
                    size="sm"
                    onClick={() => {
                      setSubjectId(preset.subjectId);
                      setGradeFilter({ gradeIds: [preset.gradeId], touched: true });
                      setPage(1);
                      setChoosingFromList(true);
                    }}
                  >
                    Đổi đề
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid shrink-0 gap-2 sm:grid-cols-3">
                  <NativeSelect
                    aria-label="Môn học"
                    value={subjectId}
                    onChange={(e) => {
                      setSubjectId(e.target.value);
                      setPage(1);
                    }}
                    className="h-9"
                  >
                    <option value="">Tất cả môn</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </NativeSelect>

                  <NativeSelect
                    aria-label="Lớp"
                    value={gradeSelectValue}
                    onChange={(e) => handleGradeSelectChange(e.target.value)}
                    className="h-9"
                  >
                    {autoGradeIds.length >= 2 ? (
                      <option value={AUTO_GRADES_VALUE}>Lớp của các bé</option>
                    ) : null}
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                    <option value="">Tất cả lớp</option>
                  </NativeSelect>

                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-foreground/50" />
                    <Input
                      type="search"
                      aria-label="Tìm tên đề"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Tìm tên đề…"
                      className="h-9 pl-8"
                    />
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-auto rounded-base border-2 border-border bg-secondary-background">
                  {listState.loading && listState.rows.length === 0 ? (
                    <p className="p-4 text-sm text-foreground/60">Đang tải…</p>
                  ) : listState.error ? (
                    <p className="p-4 text-sm text-danger-ink">{listState.error}</p>
                  ) : listState.rows.length === 0 ? (
                    <p className="p-4 text-sm text-foreground/60">Không tìm thấy đề phù hợp.</p>
                  ) : (
                    <ul className="divide-y divide-border/20">
                      {listState.rows.map((quiz) => {
                        const checked = selectedQuiz?.id === quiz.id;
                        return (
                          <li
                            key={quiz.id}
                            className="flex items-center gap-2 px-3 py-2.5 hover:bg-main/5"
                          >
                            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                              <input
                                type="radio"
                                name="assignQuizChoice"
                                checked={checked}
                                onChange={() =>
                                  setSelectedQuiz({
                                    id: quiz.id,
                                    title: quiz.title,
                                    gradeId: quiz.gradeId,
                                  })
                                }
                                className="mt-1 size-4 accent-black"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-base text-sm">{quiz.title}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <Badge variant="muted">{quiz.subjectName}</Badge>
                                  <Badge variant="muted">{quiz.gradeName}</Badge>
                                  <Badge variant="muted">{quiz.questionCount} câu</Badge>
                                </div>
                              </div>
                            </label>
                            <QuizPreview
                              quizId={quiz.id}
                              title={quiz.title}
                              trigger={
                                <Button
                                  type="button"
                                  variant="neutral"
                                  size="icon"
                                  aria-label={`Xem trước ${quiz.title}`}
                                  className="size-8 shrink-0"
                                >
                                  <Eye className="size-4" />
                                </Button>
                              }
                            />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-2 text-xs">
                  <Button
                    type="button"
                    variant="neutral"
                    size="sm"
                    disabled={listState.page <= 1 || listState.loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ← Trước
                  </Button>
                  <span className="text-foreground/70">
                    Trang {listState.page}/{listState.totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="neutral"
                    size="sm"
                    disabled={listState.page >= listState.totalPages || listState.loading}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Sau →
                  </Button>
                </div>
              </>
            )}

            {mismatches.length > 0 ? (
              <p className="shrink-0 rounded-base border border-warning-line bg-warning-tint px-3 py-1.5 text-xs text-warning-ink">
                Lưu ý:{' '}
                {mismatches.map((m) => `${m.kidName} (${m.kidGrade})`).join(', ')} khác lớp với đề.
              </p>
            ) : null}
          </div>

          <input type="hidden" name="quizId" value={activeQuiz?.id ?? ''} />
          {selectedKidIds.map((id) => (
            <input key={id} type="hidden" name="kidIds" value={id} />
          ))}

          {/* Step 3: Due date + Submit */}
          <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-t border-border/20 pt-3">
            <div className="flex min-w-48 flex-1 flex-col gap-1.5">
              <Label htmlFor="assign-dueAt" className="font-heading text-sm">
                3. Hạn nộp (tùy chọn)
              </Label>
              <DateTimePicker
                id="assign-dueAt"
                name="dueAt"
                placeholder="Không giới hạn…"
                triggerClassName="h-9"
              />
            </div>

            <Button
              type="submit"
              disabled={pending || !activeQuiz || selectedKidIds.length === 0}
              className="shadow-[2px_2px_0_0_var(--color-border)]"
            >
              {pending ? 'Đang giao bài...' : 'Giao bài'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
