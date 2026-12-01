'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionState } from '@/core/actions';
import { requirePermission } from '@/core/auth/session';
import { PATHS } from '@/core/routes';
import type { Json } from '@/core/supabase/database.types';
import { createClient } from '@/core/supabase/server';
import { pointsFor } from '@/plugins/kids-learning/question-bank';
import { isOwnImagePath } from '@/plugins/kids-learning/question-bank/server';
import { enabledMap } from '@/plugins/kids-learning/question-types/server';
import { getPlugin } from '@/plugins/kids-learning/question-types';
import { validateDraftItems, type DraftItem } from './lib/draft';
import { generateJson } from './lib/gemini';
import { buildPrompt } from './lib/prompt';
import { quotaLeft } from './lib/quota';
import { draftRequest } from './lib/schemas';

const AI_TYPES = ['mcq', 'fill', 'number', 'order', 'match'] as const;
const BUSY = 'AI đang bận, thử lại sau ít phút';
const BAD_DRAFT = 'AI trả về đề không dùng được, thử lại nhé';
const QUOTA = 'Hôm nay bạn đã tạo đủ 10 lần, mai thử lại nhé';

export type DraftState = ActionState & {
  draft?: { title: string; items: DraftItem[]; topics: { id: string; name: string }[] };
  dropped?: number;
  left?: number;
};

function readRequest(fd: FormData) {
  return draftRequest.safeParse({
    subjectId: fd.get('subjectId'),
    gradeId: fd.get('gradeId'),
    topicIds: fd.getAll('topicIds').map(String).filter(Boolean),
    count: Number(fd.get('count') || 10),
    types: fd.getAll('types'),
    lang: fd.get('lang'),
    note: fd.get('note') ?? '',
  });
}

export async function generateQuizDraft(_: DraftState, fd: FormData): Promise<DraftState> {
  const user = await requirePermission('quizzes.author');
  const parsed = readRequest(fd);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Thiếu thông tin' };
  const map = await enabledMap();
  const types = parsed.data.types.filter((type) => map[type] !== false);
  if (types.length === 0) return { ok: false, error: 'Chọn ít nhất một dạng câu đang bật' };

  const sb = await createClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const history = await sb
    .from('ai_generations')
    .select('created_at')
    .eq('user_id', user.id)
    .gte('created_at', since);
  if (history.error) return { ok: false, error: 'Không kiểm tra được lượt tạo' };
  const left = quotaLeft(
    (history.data ?? []).map((row) => row.created_at),
    new Date(),
  );
  if (left === 0) return { ok: false, error: QUOTA };

  const uniqueTopicIds = [...new Set(parsed.data.topicIds)];
  const [subject, grade, topicsRes] = await Promise.all([
    sb.from('subjects').select('name').eq('id', parsed.data.subjectId).maybeSingle(),
    sb.from('grades').select('name').eq('id', parsed.data.gradeId).maybeSingle(),
    uniqueTopicIds.length > 0
      ? sb.from('topics').select('id, name, subject_id, grade_id').in('id', uniqueTopicIds)
      : Promise.resolve({
          data: [] as { id: string; name: string; subject_id: string; grade_id: string }[],
          error: null,
        }),
  ]);
  if (!subject.data || !grade.data) return { ok: false, error: 'Không tìm thấy môn hoặc lớp' };
  const loadedTopics = topicsRes.data ?? [];
  if (
    topicsRes.error ||
    loadedTopics.length !== uniqueTopicIds.length ||
    loadedTopics.some(
      (t) => t.subject_id !== parsed.data.subjectId || t.grade_id !== parsed.data.gradeId,
    )
  ) {
    return { ok: false, error: 'Chủ đề không hợp lệ' };
  }
  const chosenTopics = loadedTopics.map((t) => ({ id: t.id, name: t.name }));

  const prompt = buildPrompt({
    subjectName: subject.data.name,
    gradeName: grade.data.name,
    topicNames: chosenTopics.map((t) => t.name),
    count: parsed.data.count,
    types,
    lang: parsed.data.lang,
    note: parsed.data.note,
  });
  const generated = await generateJson(prompt.text, prompt.responseSchema);
  if (!generated.ok) {
    return {
      ok: false,
      error: generated.reason === 'config' ? 'AI chưa được cấu hình đúng, báo quản trị viên' : BUSY,
    };
  }

  const logged = await sb.from('ai_generations').insert({});
  if (logged.error) return { ok: false, error: 'Không ghi được lượt tạo' };

  const body = generated.json as { title?: unknown; items?: unknown };
  const title =
    typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 100) : 'Đề AI';
  const checked = validateDraftItems(body.items, types, chosenTopics);
  if (checked.items.length === 0) return { ok: false, error: BAD_DRAFT };
  return {
    ok: true,
    draft: { title, items: checked.items, topics: chosenTopics },
    dropped: checked.dropped,
    left: left - 1,
  };
}

type SaveItem = DraftItem & { imagePath?: string };

const saveHead = z.object({ subjectId: z.uuid(), gradeId: z.uuid() });
const saveItems = z
  .array(
    z.object({
      type: z.string(),
      prompt: z.string().trim().min(1, 'Nhập đề bài').max(500, 'Đề bài tối đa 500 ký tự'),
      content: z.unknown(),
      answer: z.unknown(),
      topicId: z.uuid().nullable(),
      difficulty: z.enum(['easy', 'medium', 'hard']),
      imagePath: z.string().optional(),
    }),
  )
  .min(1, 'Đề cần ít nhất 1 câu')
  .max(50, 'Đề tối đa 50 câu');

export async function saveDraftQuiz(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission('quizzes.author');
  const title = String(fd.get('title') ?? '')
    .trim()
    .slice(0, 100);
  const head = saveHead.safeParse({
    subjectId: fd.get('subjectId'),
    gradeId: fd.get('gradeId'),
  });
  const lang = fd.get('lang') === 'en' ? 'en' : 'vi';
  if (!title || !head.success) return { ok: false, error: 'Thiếu thông tin đề' };
  const { subjectId, gradeId } = head.data;
  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get('items') ?? '[]'));
  } catch {
    return { ok: false, error: 'Danh sách câu không hợp lệ' };
  }
  const list = saveItems.safeParse(raw);
  if (!list.success)
    return { ok: false, error: list.error.issues[0]?.message ?? 'Câu không hợp lệ' };
  const items: SaveItem[] = list.data;

  const map = await enabledMap();
  const ready: SaveItem[] = [];
  for (const item of items) {
    if (!AI_TYPES.includes(item.type as (typeof AI_TYPES)[number]) || map[item.type] === false) {
      return { ok: false, error: 'Dạng câu đang tắt' };
    }
    const plugin = getPlugin(item.type);
    if (!plugin) return { ok: false, error: 'Dạng câu không tồn tại' };
    const content = plugin.contentSchema.safeParse(item.content);
    if (!content.success)
      return { ok: false, error: content.error.issues[0]?.message ?? 'Nội dung không hợp lệ' };
    const answer = plugin.answerSchema.safeParse(item.answer);
    if (!answer.success)
      return { ok: false, error: answer.error.issues[0]?.message ?? 'Đáp án không hợp lệ' };
    const cross = plugin.validateAnswer?.(content.data, answer.data);
    if (cross) return { ok: false, error: cross };
    if (item.imagePath && !isOwnImagePath(item.imagePath, user.id))
      return { ok: false, error: 'Ảnh không hợp lệ' };
    ready.push({ ...item, content: content.data, answer: answer.data });
  }

  const sb = await createClient();
  const itemTopicIds = [
    ...new Set(ready.map((item) => item.topicId).filter((id): id is string => Boolean(id))),
  ];
  if (itemTopicIds.length > 0) {
    const topicsRes = await sb
      .from('topics')
      .select('id, subject_id, grade_id')
      .in('id', itemTopicIds);
    if (
      topicsRes.error ||
      (topicsRes.data ?? []).length !== itemTopicIds.length ||
      (topicsRes.data ?? []).some((t) => t.subject_id !== subjectId || t.grade_id !== gradeId)
    ) {
      return { ok: false, error: 'Chủ đề không hợp lệ' };
    }
  }

  const questionIds: string[] = [];
  let quizId = '';
  const fail = async (error: string) => {
    if (quizId) await sb.from('quizzes').delete().eq('id', quizId);
    if (questionIds.length > 0) await sb.from('questions').delete().in('id', questionIds);
    return { ok: false as const, error };
  };

  for (const item of ready) {
    const inserted = await sb
      .from('questions')
      .insert({
        type: item.type,
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: item.topicId,
        difficulty: item.difficulty,
        lang,
        prompt: item.prompt,
        content: item.content as NonNullable<Json>,
        answer: item.answer as NonNullable<Json>,
        image_path: item.imagePath || null,
      })
      .select('id')
      .single();
    if (inserted.error || !inserted.data) return fail('Không lưu được câu');
    questionIds.push(inserted.data.id);
  }

  const quiz = await sb
    .from('quizzes')
    .insert({ title, subject_id: subjectId, grade_id: gradeId })
    .select('id')
    .single();
  if (quiz.error || !quiz.data) return fail('Không lưu được đề');
  quizId = quiz.data.id;
  const links = await sb.from('quiz_questions').insert(
    questionIds.map((questionId, position) => ({
      quiz_id: quizId,
      question_id: questionId,
      position,
      points: pointsFor(ready[position].difficulty),
    })),
  );
  if (links.error) return fail('Không gắn được câu vào đề');

  revalidatePath(PATHS.parent.quizzes);
  redirect(PATHS.parent.quiz(quizId));
}
