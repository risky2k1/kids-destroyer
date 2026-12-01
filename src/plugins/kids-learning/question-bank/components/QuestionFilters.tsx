'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Filter, Search, X } from 'lucide-react';
import { Button } from '@/themes/neobrutal/ui/button';
import { Input } from '@/themes/neobrutal/ui/input';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import { DIFFICULTIES, type Difficulty } from '../lib/difficulty';
import { buildQuestionFilterQuery, type QuestionOriginFilter } from '../lib/filters';

type Option = { id: string; name: string };
type TopicOption = Option & { subjectId: string; gradeId: string };

const SEARCH_DEBOUNCE_MS = 350;

export function QuestionFilters({
  subjects,
  grades,
  topics = [],
  types,
  q = '',
  subject,
  grade,
  topic = '',
  type,
  difficulty = '',
  origin = '',
  area = 'admin',
  listPath,
}: {
  subjects: Option[];
  grades: Option[];
  topics?: TopicOption[];
  types: Option[];
  q?: string;
  subject: string;
  grade: string;
  topic?: string;
  type: string;
  difficulty?: '' | Difficulty;
  origin?: QuestionOriginFilter;
  area?: 'admin' | 'parent';
  listPath: string;
}) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  const [pendingQ, setPendingQ] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [typingPending, setTypingPending] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const debounceRef = useRef<number | null>(null);

  if (prevQ !== q) {
    setPrevQ(q);
    if (pendingQ !== null && q === pendingQ) {
      setPendingQ(null);
    } else if (pendingQ === null && !isFocused && !typingPending) {
      setSearchText(q);
    }
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  function cancelDebounce() {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setTypingPending(false);
  }

  const visibleTopics = topics.filter(
    (item) => (!subject || item.subjectId === subject) && (!grade || item.gradeId === grade),
  );
  const fallbackTopic =
    topic && !visibleTopics.some((item) => item.id === topic)
      ? topics.find((item) => item.id === topic)
      : undefined;
  const activeTopicValue =
    visibleTopics.some((item) => item.id === topic) || fallbackTopic ? topic : '';

  function push(next: {
    q?: string;
    subject?: string;
    grade?: string;
    topic?: string;
    type?: string;
    difficulty?: '' | Difficulty;
    origin?: QuestionOriginFilter;
  }) {
    cancelDebounce();
    const subjectId = next.subject ?? subject;
    const gradeId = next.grade ?? grade;
    const resetTopic = next.subject !== undefined || next.grade !== undefined;
    const topicId = next.topic ?? (resetTopic ? '' : activeTopicValue);
    const nextQ = (next.q ?? searchText).trim();
    setPendingQ(nextQ !== q ? nextQ : null);
    const qs = buildQuestionFilterQuery({
      q: nextQ,
      subjectId,
      gradeId,
      topicId,
      type: next.type ?? type,
      difficulty: next.difficulty ?? difficulty,
      origin: next.origin ?? origin,
      page: 1,
    });
    router.push(qs ? `${listPath}?${qs}` : listPath);
  }

  function handleSearchChange(value: string) {
    setSearchText(value);
    cancelDebounce();
    setTypingPending(true);
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      setTypingPending(false);
      push({ q: value });
    }, SEARCH_DEBOUNCE_MS);
  }

  const selectClass = 'h-7 w-36 py-0 text-xs';
  const activeFilterCount = [subject, grade, activeTopicValue, type, difficulty, origin].filter(
    Boolean,
  ).length;

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <form
        className="relative inline-flex items-center"
        onSubmit={(event) => {
          event.preventDefault();
          push({ q: searchText });
        }}
      >
        <Search className="pointer-events-none absolute left-2 size-3.5 text-foreground/50" />
        <Input
          type="text"
          aria-label="Tìm câu hỏi"
          placeholder="Tìm đề bài..."
          value={searchText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(event) => handleSearchChange(event.target.value)}
          className="h-7 w-44 py-0 pl-7 pr-6 text-xs"
        />
        {searchText && (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => {
              setSearchText('');
              push({ q: '' });
            }}
            className="absolute right-1.5 inline-flex size-4 items-center justify-center rounded-sm text-foreground/60 hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        )}
      </form>

      <Button
        type="button"
        variant={activeFilterCount > 0 ? 'default' : 'neutral'}
        size="xs"
        aria-expanded={filtersOpen}
        className="h-7 md:hidden"
        onClick={() => setFiltersOpen((open) => !open)}
      >
        <Filter className="size-3" />
        {activeFilterCount > 0 ? `Bộ lọc (${activeFilterCount})` : 'Bộ lọc'}
      </Button>

      <div
        className={
          filtersOpen
            ? 'flex w-full flex-wrap items-center gap-2 md:inline-flex md:w-auto'
            : 'hidden md:inline-flex md:flex-wrap md:items-center md:gap-2'
        }
      >
        <NativeSelect
          aria-label="Môn"
          value={subject}
          className={selectClass}
          onChange={(event) => push({ subject: event.target.value })}
        >
          <option value="">Tất cả môn</option>
          {subjects.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Lớp"
          value={grade}
          className={selectClass}
          onChange={(event) => push({ grade: event.target.value })}
        >
          <option value="">Tất cả lớp</option>
          {grades.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Chủ đề"
          value={activeTopicValue}
          className={selectClass}
          onChange={(event) => push({ topic: event.target.value })}
        >
          <option value="">Tất cả chủ đề</option>
          {fallbackTopic ? <option value={fallbackTopic.id}>{fallbackTopic.name}</option> : null}
          {visibleTopics.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Dạng"
          value={type}
          className={selectClass}
          onChange={(event) => push({ type: event.target.value })}
        >
          <option value="">Tất cả dạng</option>
          {types.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Độ khó"
          value={difficulty}
          className="h-7 w-32 py-0 text-xs"
          onChange={(event) => push({ difficulty: event.target.value as '' | Difficulty })}
        >
          <option value="">Tất cả độ khó</option>
          {DIFFICULTIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Nguồn"
          value={origin}
          className="h-7 w-36 py-0 text-xs"
          onChange={(event) => push({ origin: event.target.value as QuestionOriginFilter })}
        >
          {area === 'parent' ? (
            <>
              <option value="">Tất cả khả dụng</option>
              <option value="system">Hệ thống</option>
              <option value="mine">Của tôi</option>
            </>
          ) : (
            <>
              <option value="">Tất cả</option>
              <option value="system">Hệ thống</option>
              <option value="parent">Phụ huynh</option>
            </>
          )}
        </NativeSelect>
      </div>
    </div>
  );
}
