import { z } from 'zod';
import type { Difficulty } from './difficulty';

export const DEFAULT_PAGE_SIZE = 25;

export type QuestionOriginFilter = '' | 'system' | 'parent' | 'mine';

export type QuestionPageFilter = {
  q: string;
  subjectId: string;
  gradeId: string;
  topicId: string;
  type: string;
  difficulty: '' | Difficulty;
  origin: QuestionOriginFilter;
  page: number;
  pageSize: number;
};

const uuidSchema = z.uuid();

const VALID_DIFFICULTIES = new Set<string>(['easy', 'medium', 'hard']);
const VALID_ORIGINS = new Set<string>(['system', 'parent', 'mine']);

function cleanUuid(raw: string | undefined): string {
  const value = raw?.trim() ?? '';
  if (!value) return '';
  return uuidSchema.safeParse(value).success ? value : '';
}

function cleanPage(raw: string | undefined): number {
  const value = raw?.trim() ?? '';
  if (!value) return 1;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function cleanPageSize(pageSize: number | undefined): number {
  if (pageSize === undefined) return DEFAULT_PAGE_SIZE;
  return Number.isSafeInteger(pageSize) && pageSize >= 1 ? pageSize : DEFAULT_PAGE_SIZE;
}

/** Parses URL query parameters into a sanitized QuestionPageFilter. */
export function parseQuestionFilter(
  raw: Record<string, string | undefined>,
  pageSize?: number,
): QuestionPageFilter {
  const difficulty = raw.difficulty?.trim() ?? '';
  const origin = raw.origin?.trim() ?? '';
  return {
    q: raw.q?.trim() ?? '',
    subjectId: cleanUuid(raw.subject ?? raw.subjectId),
    gradeId: cleanUuid(raw.grade ?? raw.gradeId),
    topicId: cleanUuid(raw.topic ?? raw.topicId),
    type: raw.type?.trim() ?? '',
    difficulty: VALID_DIFFICULTIES.has(difficulty) ? (difficulty as Difficulty) : '',
    origin: VALID_ORIGINS.has(origin) ? (origin as QuestionOriginFilter) : '',
    page: cleanPage(raw.page),
    pageSize: cleanPageSize(pageSize),
  };
}

/** Builds a canonical URL query string from a partial QuestionPageFilter, omitting empty values and page=1. */
export function buildQuestionFilterQuery(filter: Partial<QuestionPageFilter>): string {
  const params = new URLSearchParams();
  const q = filter.q?.trim() ?? '';
  if (q) params.set('q', q);
  if (filter.subjectId) params.set('subject', filter.subjectId);
  if (filter.gradeId) params.set('grade', filter.gradeId);
  if (filter.topicId) params.set('topic', filter.topicId);
  if (filter.type) params.set('type', filter.type);
  if (filter.difficulty) params.set('difficulty', filter.difficulty);
  if (filter.origin) params.set('origin', filter.origin);
  if (filter.page && filter.page > 1) params.set('page', String(filter.page));
  return params.toString();
}

/** Escapes %, _, and \ for PostgreSQL ILIKE literal matching. */
export function escapeLikePattern(q: string): string {
  return q.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
