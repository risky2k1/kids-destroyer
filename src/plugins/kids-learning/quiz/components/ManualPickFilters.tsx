'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { DIFFICULTIES } from '@/plugins/kids-learning/question-bank';
import { Badge } from '@/themes/neobrutal/ui/badge';
import { Input } from '@/themes/neobrutal/ui/input';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import type { Area } from '../lib/area';

type Option = { id: string; name: string };

export type ManualFiltersState = {
  q: string;
  topicId: string;
  type: string;
  difficulty: string;
  origin: string;
  page: number;
};

const SEARCH_DEBOUNCE_MS = 300;

/** Filter toolbar for Step 2B manual question selection. */
export function ManualPickFilters({
  area,
  subjectName,
  gradeName,
  topics,
  types,
  filters,
  onChange,
}: {
  area: Area;
  subjectName: string;
  gradeName: string;
  topics: Option[];
  types: Option[];
  filters: ManualFiltersState;
  onChange: (patch: Partial<ManualFiltersState>) => void;
}) {
  const [searchInput, setSearchInput] = useState(filters.q);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, []);

  function handleSearchChange(value: string) {
    setSearchInput(value);
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      onChange({ q: value });
    }, SEARCH_DEBOUNCE_MS);
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/15 bg-secondary-background px-4 py-2.5">
      <Badge variant="neutral">{subjectName}</Badge>
      <Badge variant="neutral">{gradeName}</Badge>
      <form
        className="relative inline-flex items-center"
        onSubmit={(event) => {
          event.preventDefault();
          if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
          onChange({ q: searchInput });
        }}
      >
        <Search className="pointer-events-none absolute left-2 size-3.5 text-foreground/50" />
        <Input
          type="text"
          aria-label="Tìm câu hỏi"
          placeholder="Tìm đề bài..."
          value={searchInput}
          onChange={(event) => handleSearchChange(event.target.value)}
          className="h-7 w-48 py-0 pr-6 pl-7 text-xs"
        />
        {searchInput ? (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => {
              setSearchInput('');
              if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
              onChange({ q: '' });
            }}
            className="absolute right-1.5 inline-flex size-4 items-center justify-center text-foreground/60 hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        ) : null}
      </form>

      <NativeSelect
        aria-label="Chủ đề"
        value={filters.topicId}
        className="h-7 w-36 py-0 text-xs"
        onChange={(event) => onChange({ topicId: event.target.value })}
      >
        <option value="">Tất cả chủ đề</option>
        {topics.map((topic) => (
          <option key={topic.id} value={topic.id}>
            {topic.name}
          </option>
        ))}
      </NativeSelect>

      <NativeSelect
        aria-label="Dạng"
        value={filters.type}
        className="h-7 w-36 py-0 text-xs"
        onChange={(event) => onChange({ type: event.target.value })}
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
        value={filters.difficulty}
        className="h-7 w-32 py-0 text-xs"
        onChange={(event) => onChange({ difficulty: event.target.value })}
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
        value={filters.origin}
        className="h-7 w-36 py-0 text-xs"
        onChange={(event) => onChange({ origin: event.target.value })}
      >
        {area === 'parent' ? (
          <>
            <option value="">Tất cả khả dụng</option>
            <option value="system">Hệ thống</option>
            <option value="mine">Của tôi</option>
          </>
        ) : (
          <>
            <option value="">Tất cả nguồn</option>
            <option value="system">Hệ thống</option>
            <option value="parent">Phụ huynh</option>
          </>
        )}
      </NativeSelect>
    </div>
  );
}
