'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { can, type Principal } from '@/core/acl/access';
import type { ActionState } from '@/core/actions';
import { requireAnyPermission } from '@/core/auth/session';
import { createClient } from '@/core/supabase/server';
import {
  type Difficulty,
  parseDifficulty,
  parseQuestionFilter,
  type QuestionPreviewData,
  type QuestionSummary,
} from '@/plugins/kids-learning/question-bank';
import {
  getQuestionPreview,
  getQuestionPreviews,
  listQuestionsPage,
} from '@/plugins/kids-learning/question-bank/server';
import { getPlugin } from '@/plugins/kids-learning/question-types';
import { AUTHOR_QUIZ, type Area, areaPaths, readArea } from './lib/area';
import { quizErrorMessage } from './lib/errors';
import { isQuizLocked } from './lib/lock';
import { itemsWithPoints } from './lib/points';
import { quizInput, type QuizInput } from './lib/schemas';
import {
  autoPickRequestSchema,
  difficultySchema,
  ruleSpecificity,
  wizardScopeSchema,
  type WizardItem,
  type WizardScope,
} from './lib/wizard';

const optionalId = z.uuid();

function readInput(fd: FormData) {
  let items: unknown = [];
  try {
    items = JSON.parse(String(fd.get('items') ?? '[]'));
  } catch {
    return { ok: false as const, error: 'Danh sách câu không hợp lệ' };
  }
  const parsed = quizInput.safeParse({
    title: fd.get('title'),
    subjectId: fd.get('subjectId'),
    gradeId: fd.get('gradeId'),
    items,
  });
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message };
  return { ok: true as const, data: parsed.data };
}

async function replaceItems(
  sb: Awaited<ReturnType<typeof createClient>>,
  quizId: string,
  items: { questionId: string; points: number }[],
): Promise<ActionState | null> {
  const deleted = await sb.from('quiz_questions').delete().eq('quiz_id', quizId);
  if (deleted.error) return { ok: false, error: quizErrorMessage(deleted.error) };
  const inserted = await sb.from('quiz_questions').insert(
    items.map((item, position) => ({
      quiz_id: quizId,
      question_id: item.questionId,
      position,
      points: item.points,
    })),
  );
  if (inserted.error) return { ok: false, error: quizErrorMessage(inserted.error) };
  return null;
}

async function questionsMatch(
  sb: Awaited<ReturnType<typeof createClient>>,
  data: QuizInput,
): Promise<
  { ok: true; items: { questionId: string; points: number }[] } | { ok: false; error: string }
> {
  const ids = data.items.map((item) => item.questionId);
  const { data: rows, error } = await sb
    .from('questions')
    .select('id, subject_id, grade_id, archived_at, difficulty')
    .in('id', ids);
  if (error) return { ok: false, error: quizErrorMessage(error) };
  if ((rows ?? []).length !== ids.length)
    return { ok: false, error: 'Có câu không còn trong ngân hàng' };
  const mismatch = (rows ?? []).some(
    (row) =>
      row.archived_at !== null ||
      row.subject_id !== data.subjectId ||
      row.grade_id !== data.gradeId,
  );
  if (mismatch) return { ok: false, error: 'Câu không cùng môn và lớp với đề' };
  return { ok: true, items: itemsWithPoints(rows ?? [], ids) };
}

const OWN_ROW = 'Bạn chỉ sửa được đề/câu của mình';

function refresh(fd: FormData, id?: string) {
  const paths = areaPaths(readArea(fd));
  revalidatePath(paths.quizzes);
  if (id) revalidatePath(paths.quiz(id));
}

function unknownErrorMessage(err: unknown): string {
  const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : undefined;
  return quizErrorMessage({ code });
}

async function gateLocked(sb: Awaited<ReturnType<typeof createClient>>, id: string) {
  try {
    return await isQuizLocked(sb, id);
  } catch (err) {
    return { ok: false as const, error: unknownErrorMessage(err) };
  }
}

export async function saveQuiz(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = readInput(fd);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const sb = await createClient();
  const match = await questionsMatch(sb, parsed.data);
  if (!match.ok) return { ok: false, error: match.error };
  const row = {
    title: parsed.data.title,
    subject_id: parsed.data.subjectId,
    grade_id: parsed.data.gradeId,
  };
  const id = optionalId.safeParse(fd.get('id'));

  if (!id.success) {
    const created = await sb.from('quizzes').insert(row).select('id').single();
    if (created.error || !created.data)
      return { ok: false, error: quizErrorMessage(created.error) };
    const failed = await replaceItems(sb, created.data.id, match.items);
    if (failed) {
      await sb.from('quizzes').delete().eq('id', created.data.id);
      return failed;
    }
    refresh(fd);
    redirect(areaPaths(readArea(fd)).quiz(created.data.id));
  }

  const gate = await gateLocked(sb, id.data);
  if (gate === true) return { ok: false, error: 'Đề đã được giao, không sửa được' };
  if (gate && typeof gate === 'object') return gate;
  const updated = await sb.from('quizzes').update(row).eq('id', id.data).select('id');
  if (updated.error) return { ok: false, error: quizErrorMessage(updated.error) };
  if ((updated.data ?? []).length === 0) return { ok: false, error: OWN_ROW };
  const failed = await replaceItems(sb, id.data, match.items);
  if (failed) return failed;
  refresh(fd, id.data);
  return { ok: true };
}

export async function archiveQuiz(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAnyPermission(AUTHOR_QUIZ);
  const id = optionalId.safeParse(fd.get('id'));
  if (!id.success) return { ok: false, error: 'Có lỗi, thử lại' };
  const sb = await createClient();
  const gate = await gateLocked(sb, id.data);
  if (gate === true) return { ok: false, error: 'Đề đã được giao, không lưu trữ được' };
  if (gate && typeof gate === 'object') return gate;
  const archived = await sb
    .from('quizzes')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id.data)
    .select('id');
  if (archived.error) return { ok: false, error: quizErrorMessage(archived.error) };
  if ((archived.data ?? []).length === 0) return { ok: false, error: OWN_ROW };
  refresh(fd, id.data);
  redirect(areaPaths(readArea(fd)).quizzes);
}

export async function duplicateQuiz(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAnyPermission(AUTHOR_QUIZ);
  const id = optionalId.safeParse(fd.get('id'));
  if (!id.success) return { ok: false, error: 'Có lỗi, thử lại' };
  const sb = await createClient();
  const existing = await sb
    .from('quizzes')
    .select('title, subject_id, grade_id, quiz_questions(position, points, question_id)')
    .eq('id', id.data)
    .maybeSingle();
  if (existing.error) return { ok: false, error: quizErrorMessage(existing.error) };
  if (!existing.data) return { ok: false, error: 'Không tìm thấy đề' };
  const title = `(bản sao) ${existing.data.title}`.slice(0, 100);
  const created = await sb
    .from('quizzes')
    .insert({ title, subject_id: existing.data.subject_id, grade_id: existing.data.grade_id })
    .select('id')
    .single();
  if (created.error || !created.data) return { ok: false, error: quizErrorMessage(created.error) };
  const items = (existing.data.quiz_questions ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((item) => ({ questionId: item.question_id, points: Number(item.points) }));
  if (items.length > 0) {
    const failed = await replaceItems(sb, created.data.id, items);
    if (failed) {
      await sb.from('quizzes').delete().eq('id', created.data.id);
      return failed;
    }
  }
  refresh(fd);
  redirect(areaPaths(readArea(fd)).quiz(created.data.id));
}

function clampWizardScope(user: Principal, scope: WizardScope): WizardScope {
  if (can(user, 'questions.manage')) return scope;
  return scope === 'all' || scope === 'parent' ? 'systemOrMine' : scope;
}

function mapPickedRow(row: {
  id: string;
  prompt: string;
  type: string;
  difficulty: string;
  topic_id: string | null;
}): WizardItem {
  return {
    questionId: row.id,
    prompt: row.prompt,
    type: row.type,
    typeName: getPlugin(row.type)?.name ?? row.type,
    topicId: row.topic_id ?? null,
    difficulty: parseDifficulty(row.difficulty),
  };
}

const countMatchingSchema = z.object({
  subjectId: z.uuid(),
  gradeId: z.uuid(),
  topicId: z.uuid().nullable(),
  type: z.string().min(1).nullable(),
  difficulty: difficultySchema.nullable(),
  scope: wizardScopeSchema,
  excludeIds: z.array(z.uuid()),
});

/** Counts active bank questions matching a wizard rule while enforcing caller scope. */
export async function countMatchingQuestionsAction(input: {
  subjectId: string;
  gradeId: string;
  topicId: string | null;
  type: string | null;
  difficulty: Difficulty | null;
  scope: WizardScope;
  excludeIds: string[];
}): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const user = await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = countMatchingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const scope = clampWizardScope(user, parsed.data.scope);
  const sb = await createClient();
  const { data, error } = await sb.rpc('count_matching_questions', {
    p_subject_id: parsed.data.subjectId,
    p_grade_id: parsed.data.gradeId,
    p_topic_id: parsed.data.topicId ?? undefined,
    p_type: parsed.data.type ?? undefined,
    p_difficulty: parsed.data.difficulty ?? undefined,
    p_scope: scope,
    p_exclude_ids: parsed.data.excludeIds,
  });
  if (error) return { ok: false, error: quizErrorMessage(error) };
  return { ok: true, count: Number(data ?? 0) };
}

/** Picks non-overlapping random questions across rules, running narrowest rules first. */
export async function pickAutoQuestionsAction(
  input: z.infer<typeof autoPickRequestSchema>,
): Promise<{ ok: true; items: WizardItem[] } | { ok: false; error: string }> {
  const user = await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = autoPickRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const scope = clampWizardScope(user, parsed.data.scope);
  const sb = await createClient();
  const ordered = parsed.data.rules
    .map((rule, index) => ({ rule, index }))
    .sort((a, b) => ruleSpecificity(b.rule) - ruleSpecificity(a.rule) || a.index - b.index);

  const accumulatedExclude = [...parsed.data.excludeIds];
  const pickedByRuleIndex = new Map<number, WizardItem[]>();

  for (const { rule, index } of ordered) {
    const { data, error } = await sb.rpc('pick_random_questions', {
      p_subject_id: parsed.data.subjectId,
      p_grade_id: parsed.data.gradeId,
      p_topic_id: rule.topicId ?? undefined,
      p_type: rule.type ?? undefined,
      p_difficulty: rule.difficulty ?? undefined,
      p_scope: scope,
      p_exclude_ids: accumulatedExclude,
      p_limit: rule.count,
    });
    if (error) return { ok: false, error: quizErrorMessage(error) };

    const rows = data ?? [];
    if (rows.length < rule.count) {
      return {
        ok: false,
        error: `Không đủ câu không trùng nhau ở dòng ${index + 1}, vui lòng giảm số lượng hoặc thu hẹp điều kiện`,
      };
    }

    const mapped = rows.map((row) => mapPickedRow(row));
    pickedByRuleIndex.set(index, mapped);
    for (const row of rows) accumulatedExclude.push(row.id);
  }

  const items: WizardItem[] = [];
  for (let i = 0; i < parsed.data.rules.length; i++) {
    items.push(...(pickedByRuleIndex.get(i) ?? []));
  }
  return { ok: true, items };
}

const searchBankSchema = z.object({
  subjectId: z.uuid(),
  gradeId: z.uuid(),
  q: z.string().optional(),
  topicId: z.string().optional(),
  type: z.string().optional(),
  difficulty: z.string().optional(),
  origin: z.string().optional(),
  page: z.number().int().min(1).optional(),
  area: z.enum(['admin', 'parent']),
});

/** Searches paginated question bank rows for Step 2B manual selection. */
export async function searchBankQuestionsAction(input: {
  subjectId: string;
  gradeId: string;
  q?: string;
  topicId?: string;
  type?: string;
  difficulty?: string;
  origin?: string;
  page?: number;
  area: Area;
}): Promise<
  | { ok: true; rows: QuestionSummary[]; total: number; page: number; totalPages: number }
  | { ok: false; error: string }
> {
  const user = await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = searchBankSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const scope =
    parsed.data.area === 'parent' || !can(user, 'questions.manage') ? 'systemOrMine' : 'all';
  const filter = parseQuestionFilter(
    {
      q: parsed.data.q,
      subjectId: parsed.data.subjectId,
      gradeId: parsed.data.gradeId,
      topicId: parsed.data.topicId,
      type: parsed.data.type,
      difficulty: parsed.data.difficulty,
      origin: parsed.data.origin,
      page: parsed.data.page !== undefined ? String(parsed.data.page) : undefined,
    },
    20,
  );

  try {
    const result = await listQuestionsPage({ ...filter, scope });
    return {
      ok: true,
      rows: result.rows,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    };
  } catch (err) {
    return { ok: false, error: unknownErrorMessage(err) };
  }
}

const previewRequestSchema = z.object({
  questionId: z.uuid(),
  area: z.enum(['admin', 'parent']),
});

/** Loads full preview data for a single question inside wizard preview dialogs. */
export async function getQuestionPreviewAction(
  questionId: string,
  area: Area,
): Promise<{ ok: true; preview: QuestionPreviewData } | { ok: false; error: string }> {
  const user = await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = previewRequestSchema.safeParse({ questionId, area });
  if (!parsed.success) return { ok: false, error: 'Câu hỏi không hợp lệ' };

  const scope =
    can(user, 'questions.manage') && parsed.data.area === 'admin' ? 'all' : 'systemOrMine';
  try {
    const preview = await getQuestionPreview(parsed.data.questionId, scope);
    if (!preview) return { ok: false, error: 'Không tìm thấy câu hỏi' };
    return { ok: true, preview };
  } catch (err) {
    return { ok: false, error: unknownErrorMessage(err) };
  }
}

const previewDraftQuizSchema = z.object({
  questionIds: z.array(z.uuid()).min(1).max(200),
  quizId: z.uuid().optional(),
  area: z.enum(['admin', 'parent']),
});

/** Batch-loads previews for all questions in a draft quiz while enforcing scope and quiz membership. */
export async function previewDraftQuizAction(input: {
  questionIds: string[];
  quizId?: string;
  area: Area;
}): Promise<{ ok: true; items: QuestionPreviewData[] } | { ok: false; error: string }> {
  const user = await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = previewDraftQuizSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Danh sách câu không hợp lệ' };
  }

  const scope =
    can(user, 'questions.manage') && parsed.data.area === 'admin' ? 'all' : 'systemOrMine';
  try {
    let allowIds: Set<string> | undefined;
    if (parsed.data.quizId) {
      const sb = await createClient();
      const { data, error } = await sb
        .from('quiz_questions')
        .select('question_id')
        .eq('quiz_id', parsed.data.quizId);
      if (error) throw error;
      allowIds = new Set((data ?? []).map((row) => row.question_id));
    }

    const items = await getQuestionPreviews(parsed.data.questionIds, scope, allowIds);
    const uniqueRequested = new Set(parsed.data.questionIds).size;
    const uniqueReturned = new Set(items.map((item) => item.id)).size;
    if (uniqueReturned < uniqueRequested) {
      return { ok: false, error: 'Có câu không xem được' };
    }
    return { ok: true, items };
  } catch (err) {
    return { ok: false, error: unknownErrorMessage(err) };
  }
}

const swapQuestionSchema = z.object({
  subjectId: z.uuid(),
  gradeId: z.uuid(),
  topicId: z.uuid().nullable(),
  type: z.string().min(1),
  difficulty: difficultySchema,
  excludeIds: z.array(z.uuid()),
  area: z.enum(['admin', 'parent']),
});

/** Picks one random replacement question matching the same topic, type, and difficulty. */
export async function swapQuestionAction(input: {
  subjectId: string;
  gradeId: string;
  topicId: string | null;
  type: string;
  difficulty: Difficulty;
  excludeIds: string[];
  area: Area;
}): Promise<{ ok: true; item: WizardItem } | { ok: false; error: string }> {
  const user = await requireAnyPermission(AUTHOR_QUIZ);
  const parsed = swapQuestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const scope =
    can(user, 'questions.manage') && parsed.data.area === 'admin' ? 'system' : 'systemOrMine';
  const sb = await createClient();
  const { data, error } = await sb.rpc('pick_random_questions', {
    p_subject_id: parsed.data.subjectId,
    p_grade_id: parsed.data.gradeId,
    p_topic_id: parsed.data.topicId ?? undefined,
    p_type: parsed.data.type,
    p_difficulty: parsed.data.difficulty,
    p_scope: scope,
    p_exclude_ids: parsed.data.excludeIds,
    p_limit: 1,
  });
  if (error) return { ok: false, error: quizErrorMessage(error) };

  const row = (data ?? [])[0];
  if (!row) return { ok: false, error: 'Không còn câu khác cùng điều kiện' };
  return { ok: true, item: mapPickedRow(row) };
}
