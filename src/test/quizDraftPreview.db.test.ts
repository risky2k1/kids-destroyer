import { beforeAll, describe, expect, it } from 'vitest';
import { canReadQuestionInScope } from '@/plugins/kids-learning/question-bank/lib/scope';
import { seedTwoFamilies } from './db';

let s: Awaited<ReturnType<typeof seedTwoFamilies>>;
let sysQId = '';
let parentAQId = '';
let parentBQId = '';
let sharedQuizId = '';

beforeAll(async () => {
  s = await seedTwoFamilies();
  const run = Math.random().toString(36).slice(2, 8);

  const sysQ = await s.admin.client
    .from('questions')
    .insert({
      type: 'mcq',
      subject_id: s.subjectId,
      grade_id: s.gradeId,
      difficulty: 'easy',
      prompt: `DraftPreview sys ${run}`,
    })
    .select('id')
    .single();
  if (sysQ.error) throw sysQ.error;
  sysQId = sysQ.data.id;

  const qA = await s.parentA.client
    .from('questions')
    .insert({
      type: 'mcq',
      subject_id: s.subjectId,
      grade_id: s.gradeId,
      difficulty: 'medium',
      prompt: `DraftPreview parentA ${run}`,
    })
    .select('id')
    .single();
  if (qA.error) throw qA.error;
  parentAQId = qA.data.id;

  const qB = await s.parentB.client
    .from('questions')
    .insert({
      type: 'mcq',
      subject_id: s.subjectId,
      grade_id: s.gradeId,
      difficulty: 'hard',
      prompt: `DraftPreview parentB ${run}`,
    })
    .select('id')
    .single();
  if (qB.error) throw qB.error;
  parentBQId = qB.data.id;

  const quiz = await s.admin.client
    .from('quizzes')
    .insert({
      title: `DraftPreviewQuiz-${run}`,
      subject_id: s.subjectId,
      grade_id: s.gradeId,
    })
    .select('id')
    .single();
  if (quiz.error) throw quiz.error;
  sharedQuizId = quiz.data.id;

  const link = await s.admin.client.from('quiz_questions').insert({
    quiz_id: sharedQuizId,
    question_id: parentBQId,
    position: 0,
    points: 3,
  });
  if (link.error) throw link.error;
});

describe('previewDraftQuizAction scope and allowIds rules', () => {
  it('parent A can read system question and own question in requested order', async () => {
    const requested = [parentAQId, sysQId];
    const { data, error } = await s.parentA.client
      .from('questions')
      .select('id, origin, created_by')
      .in('id', requested);
    expect(error).toBeNull();

    const byId = new Map((data ?? []).map((row) => [row.id, row]));
    const allowed = requested.filter((id) => {
      const row = byId.get(id);
      return (
        row !== undefined &&
        canReadQuestionInScope(
          { origin: row.origin, createdBy: row.created_by },
          s.parentA.id,
          'systemOrMine',
        )
      );
    });
    expect(allowed).toEqual([parentAQId, sysQId]);
  });

  it('parent B private question is visible via RLS but rejected by canReadQuestionInScope', async () => {
    const { data, error } = await s.parentA.client
      .from('questions')
      .select('id, origin, created_by')
      .in('id', [sysQId, parentBQId]);
    expect(error).toBeNull();

    const rowB = (data ?? []).find((row) => row.id === parentBQId);
    expect(rowB).toBeDefined();
    expect(
      canReadQuestionInScope(
        { origin: rowB!.origin, createdBy: rowB!.created_by },
        s.parentA.id,
        'systemOrMine',
      ),
    ).toBe(false);
  });

  it('quiz_questions of a quiz parent A can read include parent B question in allowIds', async () => {
    const { data: quizLinks, error: linkErr } = await s.parentA.client
      .from('quiz_questions')
      .select('question_id')
      .eq('quiz_id', sharedQuizId);
    expect(linkErr).toBeNull();

    const allowIds = new Set((quizLinks ?? []).map((row) => row.question_id));
    expect(allowIds.has(parentBQId)).toBe(true);

    const { data: questions, error: qErr } = await s.parentA.client
      .from('questions')
      .select('id, origin, created_by')
      .in('id', [sysQId, parentBQId]);
    expect(qErr).toBeNull();

    const allowedIds = (questions ?? [])
      .filter(
        (row) =>
          allowIds.has(row.id) ||
          canReadQuestionInScope(
            { origin: row.origin, createdBy: row.created_by },
            s.parentA.id,
            'systemOrMine',
          ),
      )
      .map((row) => row.id);
    expect(allowedIds).toContain(sysQId);
    expect(allowedIds).toContain(parentBQId);
  });
});
