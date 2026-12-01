'use client';

import { useEffect, useRef, useState } from 'react';
import {
  difficultyLabel,
  difficultyTone,
  parseDifficulty,
  type QuestionPreviewData,
  type QuestionSummary,
} from '@/plugins/kids-learning/question-bank';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button } from '@/themes/neobrutal/ui/button';
import { Checkbox } from '@/themes/neobrutal/ui/checkbox';
import { getQuestionPreviewAction, searchBankQuestionsAction } from '../actions';
import type { Area } from '../lib/area';
import type { WizardItem } from '../lib/wizard';
import { ManualPickFilters, type ManualFiltersState } from './ManualPickFilters';
import { QuestionPreviewBody } from './QuestionPreviewBody';

type Option = { id: string; name: string };
type TopicOption = Option & { subjectId: string; gradeId: string };

type PreviewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: QuestionPreviewData }
  | { status: 'error'; error: string };

function toWizardItem(row: QuestionSummary): WizardItem {
  return {
    questionId: row.id,
    prompt: row.prompt,
    type: row.type,
    typeName: row.typeName,
    topicId: row.topicId,
    difficulty: row.difficulty,
  };
}

/** Step 2B: Split-pane bank search with multi-page selection and live question preview. */
export function QuizStepManualPick({
  area,
  subjectId,
  subjectName,
  gradeId,
  gradeName,
  topics,
  types,
  existingQuestionIds,
  onPicked,
  onBack,
}: {
  area: Area;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  topics: TopicOption[];
  types: Option[];
  existingQuestionIds: string[];
  onPicked: (items: WizardItem[]) => void;
  onBack: () => void;
}) {
  const [filters, setFilters] = useState<ManualFiltersState>({
    q: '',
    topicId: '',
    type: '',
    difficulty: '',
    origin: '',
    page: 1,
  });
  const [rows, setRows] = useState<QuestionSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');

  const [selectedMap, setSelectedMap] = useState<Record<string, WizardItem>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState>({ status: 'idle' });
  const [mobilePane, setMobilePane] = useState<'list' | 'preview'>('list');

  const unmountedRef = useRef(false);
  const listSeqRef = useRef(0);
  const previewSeqRef = useRef(0);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  const existingSet = new Set(existingQuestionIds);
  const scopedTopics = topics.filter(
    (topic) => topic.subjectId === subjectId && topic.gradeId === gradeId,
  );
  const selectedList = Object.values(selectedMap);

  useEffect(() => {
    const seq = ++listSeqRef.current;
    let cancelled = false;
    searchBankQuestionsAction({
      subjectId,
      gradeId,
      q: filters.q || undefined,
      topicId: filters.topicId || undefined,
      type: filters.type || undefined,
      difficulty: filters.difficulty || undefined,
      origin: filters.origin || undefined,
      page: filters.page,
      area,
    })
      .then((result) => {
        if (cancelled || listSeqRef.current !== seq) return;
        setLoadingList(false);
        if (!result.ok) {
          setListError(result.error);
          setRows([]);
          setTotal(0);
          setTotalPages(0);
          return;
        }
        setListError('');
        setRows(result.rows);
        setTotal(result.total);
        setTotalPages(result.totalPages);
      })
      .catch(() => {
        if (cancelled || listSeqRef.current !== seq) return;
        setLoadingList(false);
        setListError('Không tải được danh sách câu hỏi, thử lại');
        setRows([]);
        setTotal(0);
        setTotalPages(0);
      });
    return () => {
      cancelled = true;
    };
  }, [area, subjectId, gradeId, filters]);

  function updateFilters(patch: Partial<ManualFiltersState>) {
    setLoadingList(true);
    setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  function toggleRow(row: QuestionSummary, checked: boolean) {
    if (existingSet.has(row.id)) return;
    setSelectedMap((current) => {
      if (checked) return { ...current, [row.id]: toWizardItem(row) };
      const next = { ...current };
      delete next[row.id];
      return next;
    });
  }

  function openPreview(questionId: string) {
    setActiveId(questionId);
    setMobilePane('preview');
    const seq = ++previewSeqRef.current;
    setPreview({ status: 'loading' });
    getQuestionPreviewAction(questionId, area)
      .then((result) => {
        if (unmountedRef.current || previewSeqRef.current !== seq) return;
        setPreview(
          result.ok
            ? { status: 'ready', data: result.preview }
            : { status: 'error', error: result.error },
        );
      })
      .catch(() => {
        if (unmountedRef.current || previewSeqRef.current !== seq) return;
        setPreview({ status: 'error', error: 'Không tải được xem trước câu hỏi, thử lại' });
      });
  }

  const displayTotalPages = Math.max(totalPages, 1);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ManualPickFilters
        area={area}
        subjectName={subjectName}
        gradeName={gradeName}
        topics={scopedTopics}
        types={types}
        filters={filters}
        onChange={updateFilters}
      />

      <div className="flex shrink-0 items-center gap-2 border-b border-border/15 bg-background px-4 py-2 md:hidden">
        <Button
          type="button"
          size="xs"
          variant={mobilePane === 'list' ? 'default' : 'neutral'}
          aria-pressed={mobilePane === 'list'}
          onClick={() => setMobilePane('list')}
        >
          Danh sách
        </Button>
        <Button
          type="button"
          size="xs"
          variant={mobilePane === 'preview' ? 'default' : 'neutral'}
          aria-pressed={mobilePane === 'preview'}
          onClick={() => setMobilePane('preview')}
        >
          Xem trước
        </Button>
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-4 p-4 md:grid-cols-[minmax(0,1fr)_16rem] lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div
          className={`${
            mobilePane === 'list' ? 'flex' : 'hidden'
          } min-h-0 min-w-0 flex-col rounded-base border-2 border-border bg-secondary-background md:flex`}
        >
          <div className="min-h-0 flex-1 overflow-auto">
            {loadingList ? (
              <p className="p-4 text-sm text-foreground/60">Đang tìm câu hỏi…</p>
            ) : listError ? (
              <p className="p-4 text-sm text-red-600">{listError}</p>
            ) : rows.length === 0 ? (
              <p className="p-4 text-sm text-foreground/60">Không tìm thấy câu hỏi phù hợp.</p>
            ) : (
              <ul className="divide-y divide-border/15">
                {rows.map((row) => {
                  const inQuiz = existingSet.has(row.id);
                  const checked = inQuiz || Boolean(selectedMap[row.id]);
                  const isActive = activeId === row.id;
                  return (
                    <li
                      key={row.id}
                      className={`flex items-start gap-3 px-3 py-2.5 text-sm transition-colors ${
                        isActive ? 'bg-main/15' : 'hover:bg-foreground/[0.03]'
                      }`}
                    >
                      <span className="pt-0.5">
                        <Checkbox
                          aria-label={`Chọn câu: ${row.prompt}`}
                          checked={checked}
                          disabled={inQuiz}
                          onCheckedChange={(value) => toggleRow(row, value)}
                        />
                      </span>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => openPreview(row.id)}
                        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-border focus-visible:outline-none"
                      >
                        <span className="line-clamp-2 font-heading" title={row.prompt}>
                          {row.prompt}
                        </span>
                        <span className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="muted" className="px-1.5 py-0 text-[11px]">
                            {row.typeName}
                          </Badge>
                          <Badge
                            variant={difficultyTone(parseDifficulty(row.difficulty))}
                            className="px-1.5 py-0 text-[11px]"
                          >
                            {difficultyLabel(row.difficulty)}
                          </Badge>
                          {row.topicName ? (
                            <Badge variant="muted" className="px-1.5 py-0 text-[11px]">
                              {row.topicName}
                            </Badge>
                          ) : null}
                          {inQuiz ? (
                            <Badge variant="info" className="px-1.5 py-0 text-[11px]">
                              Đã trong đề
                            </Badge>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/15 px-3 py-2 text-xs text-foreground/70">
            <span>
              Trang <b className="font-heading text-foreground">{filters.page}</b> /{' '}
              {displayTotalPages} · <b className="font-heading text-foreground">{total}</b> câu
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="neutral"
                size="xs"
                className="h-7"
                disabled={loadingList || filters.page <= 1}
                onClick={() => updateFilters({ page: filters.page - 1 })}
              >
                ← Trước
              </Button>
              <Button
                type="button"
                variant="neutral"
                size="xs"
                className="h-7"
                disabled={loadingList || filters.page >= totalPages}
                onClick={() => updateFilters({ page: filters.page + 1 })}
              >
                Sau →
              </Button>
            </div>
          </div>
        </div>

        <aside
          className={`${
            mobilePane === 'preview' ? 'flex' : 'hidden'
          } min-h-0 min-w-0 flex-col overflow-auto rounded-base border-2 border-border bg-secondary-background p-4 md:flex`}
        >
          <h3 className="mb-3 shrink-0 text-sm font-heading">Xem trước câu hỏi</h3>
          {preview.status === 'idle' ? (
            <p className="text-sm text-foreground/60">
              Chọn một câu ở danh sách bên trái để xem đề bài, hình ảnh và đáp án.
            </p>
          ) : preview.status === 'loading' ? (
            <p className="text-sm text-foreground/60">Đang tải xem trước…</p>
          ) : preview.status === 'error' ? (
            <p className="text-sm text-red-600">{preview.error}</p>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="muted">{preview.data.typeName}</Badge>
                {preview.data.topicName ? (
                  <Badge variant="muted">{preview.data.topicName}</Badge>
                ) : null}
              </div>
              <QuestionPreviewBody question={preview.data} />
            </div>
          )}
        </aside>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-border bg-background px-4 py-3">
        <div className="flex items-center gap-3">
          <Button type="button" variant="neutral" onClick={onBack}>
            ← Quay lại
          </Button>
          <span className="text-sm font-heading">Đã chọn {selectedList.length} câu</span>
        </div>
        <Button
          type="button"
          disabled={selectedList.length === 0}
          onClick={() => onPicked(selectedList)}
        >
          Thêm {selectedList.length} câu & sang Bước 3 →
        </Button>
      </div>
    </div>
  );
}
