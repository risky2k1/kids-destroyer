import 'server-only';
import { z } from 'zod';
import { enabledMap } from '@/plugins/kids-learning/question-types/server';
import { getPlugin, PLUGIN_IDS } from '@/plugins/kids-learning/question-types';
import { createClient } from '@/core/supabase/server';
import { parseDifficulty } from './lib/difficulty';
import { DEFAULT_PAGE_SIZE, escapeLikePattern, type QuestionPageFilter } from './lib/filters';
import { questionImageUrl } from './lib/image';
import { isQuestionLocked } from './lib/lock';
import type { QuestionPreviewData, QuestionSummary } from './lib/questionRow';
import { canReadQuestionInScope, scopeFilter } from './lib/scope';

const LIST =
  'id, prompt, type, subject_id, grade_id, topic_id, difficulty, origin, created_by, created_at, subjects!questions_subject_id_fkey(name), grades!questions_grade_id_fkey(name), topics!questions_topic_id_fkey(name)';

type ListRow = {
  id: string;
  prompt: string;
  type: string;
  subject_id: string;
  grade_id: string;
  topic_id: string | null;
  difficulty: string;
  origin: string;
  created_by: string;
  created_at: string;
  subjects: { name: string } | { name: string }[] | null;
  grades: { name: string } | { name: string }[] | null;
  topics: { name: string } | { name: string }[] | null;
};

const oneName = (value: ListRow['subjects']) => {
  if (!value) return '';
  return Array.isArray(value) ? (value[0]?.name ?? '') : value.name;
};

const uuid = z.uuid();

function mapListRow(row: ListRow): QuestionSummary {
  return {
    id: row.id,
    prompt: row.prompt,
    type: row.type,
    typeName: getPlugin(row.type)?.name ?? row.type,
    subjectId: row.subject_id,
    gradeId: row.grade_id,
    topicId: row.topic_id,
    subjectName: oneName(row.subjects),
    gradeName: oneName(row.grades),
    topicName: oneName(row.topics),
    difficulty: parseDifficulty(row.difficulty),
    origin: row.origin === 'parent' ? 'parent' : 'system',
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export type QuestionsPageResult = {
  rows: QuestionSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

/** Server-side filtered and paginated question bank query. */
export async function listQuestionsPage(
  params: QuestionPageFilter & { scope: 'all' | 'systemOrMine' },
): Promise<QuestionsPageResult> {
  const pageSize =
    Number.isSafeInteger(params.pageSize) && params.pageSize >= 1
      ? params.pageSize
      : DEFAULT_PAGE_SIZE;
  const requestedPage = Number.isSafeInteger(params.page) && params.page >= 1 ? params.page : 1;

  const sb = await createClient();
  let userId: string | null = null;
  if (params.scope === 'systemOrMine') {
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) {
      return { rows: [], total: 0, page: 1, pageSize, totalPages: 0 };
    }
    userId = auth.user.id;
  }

  const trimmedQuery = params.q.trim();

  const buildPageQuery = (page: number) => {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    let query = sb.from('questions').select(LIST, { count: 'exact' }).is('archived_at', null);

    if (params.scope === 'systemOrMine' && userId) {
      query = query.or(scopeFilter(userId));
      if (params.origin === 'mine') query = query.eq('created_by', userId);
      else if (params.origin === 'system') query = query.eq('origin', 'system');
    } else if (params.origin === 'system' || params.origin === 'parent') {
      query = query.eq('origin', params.origin);
    }

    if (params.subjectId && uuid.safeParse(params.subjectId).success) {
      query = query.eq('subject_id', params.subjectId);
    }
    if (params.gradeId && uuid.safeParse(params.gradeId).success) {
      query = query.eq('grade_id', params.gradeId);
    }
    if (params.topicId && uuid.safeParse(params.topicId).success) {
      query = query.eq('topic_id', params.topicId);
    }
    if (params.type) query = query.eq('type', params.type);
    if (params.difficulty) query = query.eq('difficulty', params.difficulty);
    if (trimmedQuery) {
      query = query.ilike('prompt', `%${escapeLikePattern(trimmedQuery)}%`);
    }

    return query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to);
  };

  let first = await buildPageQuery(requestedPage);
  // PostgREST rejects an offset past the end (PGRST103); re-read page 1 to learn the count, then clamp below.
  if (first.error?.code === 'PGRST103') first = await buildPageQuery(1);
  const { data, count, error } = first;
  if (error) throw error;

  const total = count ?? 0;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

  if (totalPages > 0 && requestedPage > totalPages) {
    const { data: clampedData, error: clampedError } = await buildPageQuery(totalPages);
    if (clampedError) throw clampedError;
    return {
      rows: ((clampedData ?? []) as ListRow[]).map(mapListRow),
      total,
      page: totalPages,
      pageSize,
      totalPages,
    };
  }

  return {
    rows: ((data ?? []) as ListRow[]).map(mapListRow),
    total,
    page: totalPages === 0 ? 1 : requestedPage,
    pageSize,
    totalPages,
  };
}

export async function getQuestion(id: string, scope: 'all' | 'systemOrMine' = 'all') {
  const sb = await createClient();
  let userId: string | null = null;
  if (scope === 'systemOrMine') {
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) return null;
    userId = auth.user.id;
  }
  const { data, error } = await sb
    .from('questions')
    .select(
      'id, type, subject_id, grade_id, topic_id, lang, difficulty, origin, created_by, prompt, content, answer, image_path',
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  if (!canReadQuestionInScope({ origin: data.origin, createdBy: data.created_by }, userId, scope)) {
    return null;
  }
  return {
    id: data.id,
    type: data.type,
    subjectId: data.subject_id,
    gradeId: data.grade_id,
    topicId: data.topic_id,
    lang: data.lang,
    difficulty: parseDifficulty(data.difficulty),
    prompt: data.prompt,
    imagePath: data.image_path,
    content: data.content,
    answer: data.answer,
    locked: await isQuestionLocked(sb, id),
  };
}

export type QuestionDetail = NonNullable<Awaited<ReturnType<typeof getQuestion>>>;

const PREVIEW_COLS =
  'id, prompt, type, difficulty, origin, created_by, image_path, content, answer, topics!questions_topic_id_fkey(name)';

type PreviewRow = {
  id: string;
  prompt: string;
  type: string;
  difficulty: string;
  origin: string;
  created_by: string;
  image_path: string | null;
  content: unknown;
  answer: unknown;
  topics: { name: string } | { name: string }[] | null;
};

function mapPreviewRow(row: PreviewRow): QuestionPreviewData {
  return {
    id: row.id,
    prompt: row.prompt,
    type: row.type,
    typeName: getPlugin(row.type)?.name ?? row.type,
    difficulty: parseDifficulty(row.difficulty),
    topicName: oneName(row.topics),
    imageUrl: questionImageUrl(row.image_path),
    content: row.content,
    answer: row.answer,
  };
}

/** Fetches a single question's preview payload while enforcing scope visibility. */
export async function getQuestionPreview(
  id: string,
  scope: 'all' | 'systemOrMine' = 'all',
): Promise<QuestionPreviewData | null> {
  if (!uuid.safeParse(id).success) return null;
  const sb = await createClient();
  let userId: string | null = null;
  if (scope === 'systemOrMine') {
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) return null;
    userId = auth.user.id;
  }
  const { data, error } = await sb
    .from('questions')
    .select(PREVIEW_COLS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  if (!canReadQuestionInScope({ origin: data.origin, createdBy: data.created_by }, userId, scope)) {
    return null;
  }
  return mapPreviewRow(data as PreviewRow);
}

/** Batch-fetches question previews in input order, omitting missing or out-of-scope rows. */
export async function getQuestionPreviews(
  ids: string[],
  scope: 'all' | 'systemOrMine',
  allowIds?: ReadonlySet<string>,
): Promise<QuestionPreviewData[]> {
  const validIds = [...new Set(ids.filter((id) => uuid.safeParse(id).success))];
  if (validIds.length === 0) return [];
  const sb = await createClient();
  let userId: string | null = null;
  if (scope === 'systemOrMine') {
    const { data: auth } = await sb.auth.getUser();
    userId = auth.user?.id ?? null;
  }
  const { data, error } = await sb.from('questions').select(PREVIEW_COLS).in('id', validIds);
  if (error) throw error;
  const byId = new Map<string, QuestionPreviewData>();
  for (const raw of (data ?? []) as PreviewRow[]) {
    if (
      allowIds?.has(raw.id) ||
      canReadQuestionInScope({ origin: raw.origin, createdBy: raw.created_by }, userId, scope)
    ) {
      byId.set(raw.id, mapPreviewRow(raw));
    }
  }
  return ids.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}

export async function listEnabledTypes() {
  const map = await enabledMap();
  return PLUGIN_IDS.flatMap((id) => {
    if (map[id] === false) return [];
    const plugin = getPlugin(id);
    if (!plugin) return [];
    return [{ id, name: plugin.name, description: plugin.description }];
  });
}

/** Non-archived question counts per plugin id, including disabled types. */
export async function countQuestionsByType() {
  const sb = await createClient();
  const { data } = await sb.from('questions').select('type').is('archived_at', null);
  const counts: Record<string, number> = {};
  for (const row of data ?? []) counts[row.type] = (counts[row.type] ?? 0) + 1;
  return counts;
}
