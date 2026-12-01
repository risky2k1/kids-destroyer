'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ActionState } from '@/core/actions';
import { can } from '@/core/acl/access';
import { requireAnyPermission, requirePermission } from '@/core/auth/session';
import { enabledMap } from '@/plugins/kids-learning/question-types/server';
import { AUTHOR_QUESTION, areaPaths, readArea } from '@/plugins/kids-learning/quiz';
import { PATHS } from '@/core/routes';
import type { Json } from '@/core/supabase/database.types';
import { createClient } from '@/core/supabase/server';
import { getPlugin, PLUGIN_IDS } from '@/plugins/kids-learning/question-types';
import { bulkInput, filterEligibleQuestionIds } from './lib/bulk';
import { isImagePath, isOwnImagePath } from './lib/imagePath';
import { questionErrorMessage } from './lib/errors';
import { isQuestionLocked } from './lib/lock';
import { questionMeta } from './lib/schemas';

const optionalId = z.uuid();

function readMeta(fd: FormData) {
  const topic = fd.get('topicId');
  const difficulty = fd.get('difficulty');
  return questionMeta.safeParse({
    type: fd.get('type'),
    subjectId: fd.get('subjectId'),
    gradeId: fd.get('gradeId'),
    topicId: topic ? topic : null,
    lang: fd.get('lang'),
    difficulty: difficulty || undefined,
    prompt: fd.get('prompt'),
  });
}

function readJson(fd: FormData, key: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(String(fd.get(key) ?? '')) };
  } catch {
    return { ok: false };
  }
}

function dbError(err: unknown): ActionState {
  const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : undefined;
  return { ok: false, error: questionErrorMessage({ code }) };
}

async function locked(sb: Awaited<ReturnType<typeof createClient>>, id: string) {
  try {
    return await isQuestionLocked(sb, id);
  } catch (err) {
    return dbError(err);
  }
}

const OWN_ROW = 'Bạn chỉ sửa được đề/câu của mình';

function refresh(fd: FormData, id?: string) {
  const paths = areaPaths(readArea(fd));
  revalidatePath(paths.questions);
  revalidatePath(PATHS.admin.plugins);
  if (id) revalidatePath(paths.question(id));
}

export async function saveQuestion(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAnyPermission(AUTHOR_QUESTION);
  const meta = readMeta(fd);
  if (!meta.success) return { ok: false, error: meta.error.issues[0].message };
  const plugin = getPlugin(meta.data.type);
  if (!plugin) return { ok: false, error: 'Dạng câu không tồn tại' };

  const contentJson = readJson(fd, 'content');
  const answerJson = readJson(fd, 'answer');
  if (!contentJson.ok || !answerJson.ok) return { ok: false, error: 'Nội dung không hợp lệ' };
  const content = plugin.contentSchema.safeParse(contentJson.value);
  if (!content.success) {
    return { ok: false, error: content.error.issues[0]?.message ?? 'Nội dung không hợp lệ' };
  }
  const answer = plugin.answerSchema.safeParse(answerJson.value);
  if (!answer.success) {
    return { ok: false, error: answer.error.issues[0]?.message ?? 'Đáp án không hợp lệ' };
  }
  const cross = plugin.validateAnswer?.(content.data, answer.data);
  if (cross) return { ok: false, error: cross };

  const rawImage = String(fd.get('imagePath') ?? '');
  const imagePath = rawImage || null;
  // A duplicated question keeps its source's image; the update path accepts that unchanged path.
  const imageAllowed =
    !rawImage ||
    isOwnImagePath(rawImage, user.id) ||
    (can(user, 'questions.manage') && isImagePath(rawImage));

  const id = optionalId.safeParse(fd.get('id'));
  const sb = await createClient();
  const row = {
    type: meta.data.type,
    subject_id: meta.data.subjectId,
    grade_id: meta.data.gradeId,
    topic_id: meta.data.topicId ?? null,
    lang: meta.data.lang,
    difficulty: meta.data.difficulty,
    prompt: meta.data.prompt,
    content: content.data as NonNullable<Json>,
    answer: answer.data as NonNullable<Json>,
    image_path: imagePath,
  };

  if (!id.success) {
    if (!imageAllowed) return { ok: false, error: 'Ảnh không hợp lệ' };
    const map = await enabledMap();
    if (map[meta.data.type] === false) return { ok: false, error: 'Dạng câu đang tắt' };
    const inserted = await sb.from('questions').insert(row).select('id').single();
    if (inserted.error || !inserted.data)
      return { ok: false, error: questionErrorMessage(inserted.error) };
    refresh(fd);
    redirect(areaPaths(readArea(fd)).question(inserted.data.id));
  }

  const gate = await locked(sb, id.data);
  if (gate === true) return { ok: false, error: 'Câu đã được giao, không sửa được' };
  if (gate && typeof gate === 'object') return gate;
  const existing = await sb
    .from('questions')
    .select('type, image_path')
    .eq('id', id.data)
    .maybeSingle();
  if (existing.error) return { ok: false, error: questionErrorMessage(existing.error) };
  if (!existing.data) return { ok: false, error: 'Không tìm thấy câu' };
  if (!imageAllowed && imagePath !== existing.data.image_path)
    return { ok: false, error: 'Ảnh không hợp lệ' };
  if (existing.data.type !== meta.data.type) return { ok: false, error: 'Không đổi được dạng câu' };
  const updated = await sb.from('questions').update(row).eq('id', id.data).select('id');
  if (updated.error) return { ok: false, error: questionErrorMessage(updated.error) };
  if ((updated.data ?? []).length === 0) return { ok: false, error: OWN_ROW };
  refresh(fd, id.data);
  return { ok: true };
}

export async function archiveQuestion(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAnyPermission(AUTHOR_QUESTION);
  const id = optionalId.safeParse(fd.get('id'));
  if (!id.success) return { ok: false, error: 'Có lỗi, thử lại' };
  const sb = await createClient();
  const gate = await locked(sb, id.data);
  if (gate === true) return { ok: false, error: 'Câu đã được giao, không lưu trữ được' };
  if (gate && typeof gate === 'object') return gate;
  const archived = await sb
    .from('questions')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', id.data)
    .select('id');
  if (archived.error) return { ok: false, error: questionErrorMessage(archived.error) };
  if ((archived.data ?? []).length === 0) return { ok: false, error: OWN_ROW };
  refresh(fd, id.data);
  redirect(areaPaths(readArea(fd)).questions);
}

export async function duplicateQuestion(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAnyPermission(AUTHOR_QUESTION);
  const id = optionalId.safeParse(fd.get('id'));
  if (!id.success) return { ok: false, error: 'Có lỗi, thử lại' };
  const sb = await createClient();
  const existing = await sb
    .from('questions')
    .select(
      'type, subject_id, grade_id, topic_id, lang, difficulty, prompt, content, answer, image_path',
    )
    .eq('id', id.data)
    .maybeSingle();
  if (existing.error) return { ok: false, error: questionErrorMessage(existing.error) };
  if (!existing.data) return { ok: false, error: 'Không tìm thấy câu' };
  const map = await enabledMap();
  if (map[existing.data.type] === false) return { ok: false, error: 'Dạng câu đang tắt' };
  const prompt = `(bản sao) ${existing.data.prompt}`.slice(0, 500);
  const inserted = await sb
    .from('questions')
    .insert({ ...existing.data, prompt })
    .select('id')
    .single();
  if (inserted.error || !inserted.data)
    return { ok: false, error: questionErrorMessage(inserted.error) };
  refresh(fd);
  redirect(areaPaths(readArea(fd)).question(inserted.data.id));
}

export async function setPluginEnabled(_: ActionState, fd: FormData): Promise<ActionState> {
  await requirePermission('plugins.manage');
  const id = z.string().safeParse(fd.get('id'));
  if (!id.success || !PLUGIN_IDS.includes(id.data))
    return { ok: false, error: 'Dạng câu không tồn tại' };
  const enabled = fd.get('enabled') === 'true';
  const sb = await createClient();
  const { error } = await sb.from('plugins').upsert({ id: id.data, enabled });
  if (error) return { ok: false, error: questionErrorMessage(error) };
  revalidatePath(PATHS.admin.plugins);
  revalidatePath(PATHS.admin.questions);
  revalidatePath(PATHS.admin.newQuestion);
  return { ok: true };
}

export async function bulkUpdateQuestionsAction(
  _: ActionState,
  fd: FormData,
): Promise<ActionState & { updated?: number; skipped?: number }> {
  const user = await requireAnyPermission(AUTHOR_QUESTION);
  const idsJson = readJson(fd, 'ids');
  if (!idsJson.ok) return { ok: false, error: 'Danh sách câu hỏi không hợp lệ' };

  const op = fd.get('op');
  const rawTopic = fd.get('topicId');
  const parsed = bulkInput.safeParse(
    op === 'difficulty'
      ? { op, ids: idsJson.value, difficulty: fd.get('difficulty') }
      : op === 'topic'
        ? { op, ids: idsJson.value, topicId: rawTopic ? String(rawTopic) : null }
        : { op, ids: idsJson.value },
  );
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' };
  }

  const uniqueIds = Array.from(new Set(parsed.data.ids));
  const canManage = can(user, 'questions.manage');
  const sb = await createClient();

  const { data: rows, error: rowsErr } = await sb
    .from('questions')
    .select('id, subject_id, grade_id, created_by, archived_at')
    .in('id', uniqueIds);
  if (rowsErr) return { ok: false, error: questionErrorMessage(rowsErr) };

  let targetTopic: { subjectId: string; gradeId: string } | null = null;
  if (parsed.data.op === 'topic' && parsed.data.topicId !== null) {
    const { data: topicRow, error: topicErr } = await sb
      .from('topics')
      .select('subject_id, grade_id')
      .eq('id', parsed.data.topicId)
      .maybeSingle();
    if (topicErr) return { ok: false, error: questionErrorMessage(topicErr) };
    if (!topicRow) return { ok: false, error: 'Chủ đề không tồn tại' };
    targetTopic = { subjectId: topicRow.subject_id, gradeId: topicRow.grade_id };
  }

  const candidateRows = (rows ?? []).map((row) => ({
    id: row.id,
    subjectId: row.subject_id,
    gradeId: row.grade_id,
    createdBy: row.created_by,
    archivedAt: row.archived_at,
  }));

  // Pre-filter metadata/ownership before calling question_in_use RPC on remaining candidates.
  const preFilteredIds = filterEligibleQuestionIds({
    requestedIds: uniqueIds,
    rows: candidateRows,
    userId: user.id,
    canManage,
    lockedIds: new Set(),
    op: parsed.data.op,
    targetTopic,
  });

  const lockedIds = new Set<string>();
  try {
    const checks = await Promise.all(
      preFilteredIds.map(async (id) => ({
        id,
        locked: await isQuestionLocked(sb, id),
      })),
    );
    for (const check of checks) {
      if (check.locked) lockedIds.add(check.id);
    }
  } catch (err) {
    return dbError(err);
  }

  const eligibleIds = filterEligibleQuestionIds({
    requestedIds: uniqueIds,
    rows: candidateRows,
    userId: user.id,
    canManage,
    lockedIds,
    op: parsed.data.op,
    targetTopic,
  });

  let updated = 0;
  if (eligibleIds.length > 0) {
    const patch =
      parsed.data.op === 'difficulty'
        ? { difficulty: parsed.data.difficulty }
        : parsed.data.op === 'topic'
          ? { topic_id: parsed.data.topicId }
          : { archived_at: new Date().toISOString() };

    const updateRes = await sb.from('questions').update(patch).in('id', eligibleIds).select('id');
    if (updateRes.error) return { ok: false, error: questionErrorMessage(updateRes.error) };
    updated = (updateRes.data ?? []).length;
    revalidatePath(PATHS.admin.questions);
    revalidatePath(PATHS.parent.questions);
    if (parsed.data.op === 'archive') revalidatePath(PATHS.admin.plugins);
  }

  return {
    ok: true,
    updated,
    skipped: uniqueIds.length - updated,
  };
}
