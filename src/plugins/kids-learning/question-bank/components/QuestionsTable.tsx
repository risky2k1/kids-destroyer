'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Globe,
  GraduationCap,
  Shapes,
  Tags,
  Text,
} from 'lucide-react';
import { PATHS } from '@/core/routes';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Button, buttonVariants } from '@/themes/neobrutal/ui/button';
import { Checkbox } from '@/themes/neobrutal/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/themes/neobrutal/ui/table';
import { difficultyLabel, type Difficulty } from '../lib/difficulty';
import { buildQuestionFilterQuery, type QuestionPageFilter } from '../lib/filters';
import type { QuestionSummary } from '../lib/questionRow';
import { BulkQuestionBar } from './BulkQuestionBar';

type Option = { id: string; name: string };

type TopicOption = {
  id: string;
  name: string;
  subjectId: string;
  gradeId: string;
};

const when = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

const rowClass =
  'group/row h-8 border-0! bg-transparent font-base text-foreground hover:bg-foreground/[0.03] data-[state=selected]:bg-foreground/[0.04]! data-[state=selected]:text-foreground!';
const headClass =
  'h-8 border-b border-r border-border/10 px-2 py-0 text-left text-[13px] font-base text-foreground/60';
const cellClass = 'h-8 border-b border-r border-border/10 px-2 py-0 text-[13px] whitespace-nowrap';
const checkClass = 'size-3.5 rounded-sm outline-1 outline-border/40';
const chipClass =
  'rounded-sm! border! border-border/15! bg-foreground/5 px-1.5 py-0 font-base shadow-none';

function difficultyChipClass(difficulty: Difficulty): string {
  if (difficulty === 'hard') {
    return 'rounded-sm! border! border-border! bg-main px-1.5 py-0 font-heading text-main-foreground shadow-none';
  }
  if (difficulty === 'easy') {
    return 'rounded-sm! border! border-border/20! bg-secondary-background px-1.5 py-0 font-base shadow-none';
  }
  return chipClass;
}

function originLabel(origin: 'system' | 'parent', area: 'admin' | 'parent'): string {
  if (origin === 'system') return 'Hệ thống';
  return area === 'parent' ? 'Của tôi' : 'Phụ huynh';
}

export function QuestionsTable({
  rows,
  total,
  page,
  totalPages,
  filter,
  topics,
  subjects = [],
  grades = [],
  header,
  area = 'admin',
}: {
  rows: QuestionSummary[];
  total: number;
  page: number;
  totalPages: number;
  filter: QuestionPageFilter;
  topics: TopicOption[];
  subjects?: Option[];
  grades?: Option[];
  header?: ReactNode;
  area?: 'admin' | 'parent';
}) {
  const router = useRouter();
  const root = area === 'parent' ? PATHS.parent : PATHS.admin;

  const rowsKey = `${page}:${rows.map((row) => row.id).join(',')}`;
  const [prevRowsKey, setPrevRowsKey] = useState(rowsKey);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  if (prevRowsKey !== rowsKey) {
    setPrevRowsKey(rowsKey);
    if (selected.size > 0) setSelected(new Set());
  }

  const pageIds = rows.map((row) => row.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const someSelected = pageIds.some((id) => selected.has(id));
  const selectedRows = rows.filter((row) => selected.has(row.id));

  function togglePageAll(checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const id of pageIds) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function toggleOne(id: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function pageHref(targetPage: number): string {
    const qs = buildQuestionFilterQuery({ ...filter, page: targetPage });
    return qs ? `${root.questions}?${qs}` : root.questions;
  }

  const displayTotalPages = Math.max(totalPages, 1);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {header ? (
        <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-2 border-b border-border/10 px-3 py-2 text-[13px]">
          {header}
        </div>
      ) : null}

      {selectedRows.length > 0 ? (
        <BulkQuestionBar
          selectedRows={selectedRows}
          topics={topics}
          subjects={subjects}
          grades={grades}
          area={area}
          onClear={() => setSelected(new Set())}
        />
      ) : null}

      <Table
        containerClassName="min-h-0 flex-1"
        className="w-max min-w-full border-0! bg-secondary-background text-sm"
      >
        <TableHeader className="sticky top-0 z-10 bg-secondary-background [&_tr]:border-b-0!">
          <TableRow className={rowClass}>
            <TableHead className={`${headClass} w-8`}>
              <Checkbox
                aria-label="Chọn tất cả trong trang"
                checked={allSelected}
                indeterminate={!allSelected && someSelected}
                className={checkClass}
                onCheckedChange={togglePageAll}
              />
            </TableHead>
            <TableHead className={`${headClass} max-w-md`}>
              <span className="inline-flex items-center gap-1.5">
                <Text className="size-3.5" />
                Câu
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <Shapes className="size-3.5" />
                Dạng
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5" />
                Môn
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="size-3.5" />
                Lớp
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <Tags className="size-3.5" />
                Chủ đề
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="size-3.5" />
                Độ khó
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="size-3.5" />
                Nguồn
              </span>
            </TableHead>
            <TableHead className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                Tạo lúc
              </span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow className={rowClass}>
              <TableCell className={cellClass} />
              <TableCell className={`${cellClass} text-foreground/60`} colSpan={8}>
                Chưa có câu nào.
              </TableCell>
            </TableRow>
          ) : null}

          {rows.map((row) => {
            const href = root.question(row.id);
            const isSelected = selected.has(row.id);
            return (
              <TableRow
                key={row.id}
                className={`${rowClass} cursor-pointer`}
                data-state={isSelected ? 'selected' : undefined}
                tabIndex={0}
                onClick={() => router.push(href)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') router.push(href);
                }}
              >
                <TableCell
                  className={cellClass}
                  onClick={(event) => event.stopPropagation()}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  <Checkbox
                    aria-label="Chọn câu hỏi"
                    checked={isSelected}
                    className={checkClass}
                    onCheckedChange={(checked) => toggleOne(row.id, checked)}
                  />
                </TableCell>
                <TableCell className={`${cellClass} max-w-md`}>
                  <Link
                    href={href}
                    className="block max-w-md truncate font-heading hover:underline"
                    title={row.prompt}
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    {row.prompt}
                  </Link>
                </TableCell>
                <TableCell className={cellClass}>
                  <Badge className={chipClass}>{row.typeName}</Badge>
                </TableCell>
                <TableCell className={cellClass}>{row.subjectName}</TableCell>
                <TableCell className={cellClass}>{row.gradeName}</TableCell>
                <TableCell className={cellClass}>{row.topicName || '—'}</TableCell>
                <TableCell className={cellClass}>
                  <Badge className={difficultyChipClass(row.difficulty)}>
                    {difficultyLabel(row.difficulty)}
                  </Badge>
                </TableCell>
                <TableCell className={cellClass}>
                  <Badge className={chipClass}>{originLabel(row.origin, area)}</Badge>
                </TableCell>
                <TableCell className={cellClass}>{when.format(new Date(row.createdAt))}</TableCell>
              </TableRow>
            );
          })}

          <TableRow className={rowClass}>
            <TableCell className={cellClass} />
            <TableCell className={cellClass} colSpan={8}>
              <Link href={root.newQuestion} className="text-[13px] text-foreground/60">
                + Thêm mới
              </Link>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/10 bg-secondary-background px-3 py-2 text-xs text-foreground/70">
        <span>
          Trang <b className="font-heading text-foreground">{page}</b> / {displayTotalPages} ·{' '}
          <b className="font-heading text-foreground">{total}</b> câu
        </span>
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className={buttonVariants({ variant: 'neutral', size: 'xs', className: 'h-7' })}
            >
              ← Trước
            </Link>
          ) : (
            <Button type="button" variant="neutral" size="xs" className="h-7" disabled>
              ← Trước
            </Button>
          )}
          {page < totalPages ? (
            <Link
              href={pageHref(page + 1)}
              className={buttonVariants({ variant: 'neutral', size: 'xs', className: 'h-7' })}
            >
              Sau →
            </Link>
          ) : (
            <Button type="button" variant="neutral" size="xs" className="h-7" disabled>
              Sau →
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
