import { beforeAll, describe, expect, it } from 'vitest';
import { itemsWithPoints } from '@/plugins/kids-learning/quiz/lib/points';
import { seedTwoFamilies } from './db';

let s: Awaited<ReturnType<typeof seedTwoFamilies>>;

beforeAll(async () => {
  s = await seedTwoFamilies();
});

describe('saveQuiz derives points from current difficulty', () => {
  it('stores [1, 2, 3] for easy/medium/hard and recomputes after difficulty change', async () => {
    const run = Math.random().toString(36).slice(2, 8);
    const { data: questions, error: qErr } = await s.admin.client
      .from('questions')
      .insert([
        {
          type: 'mcq',
          subject_id: s.subjectId,
          grade_id: s.gradeId,
          difficulty: 'easy',
          prompt: `Points easy ${run}`,
        },
        {
          type: 'mcq',
          subject_id: s.subjectId,
          grade_id: s.gradeId,
          difficulty: 'medium',
          prompt: `Points medium ${run}`,
        },
        {
          type: 'mcq',
          subject_id: s.subjectId,
          grade_id: s.gradeId,
          difficulty: 'hard',
          prompt: `Points hard ${run}`,
        },
      ])
      .select('id, difficulty');
    if (qErr) throw qErr;
    expect(questions).toHaveLength(3);

    const easyQ = questions!.find((q) => q.difficulty === 'easy')!;
    const mediumQ = questions!.find((q) => q.difficulty === 'medium')!;
    const hardQ = questions!.find((q) => q.difficulty === 'hard')!;
    const orderedIds = [easyQ.id, mediumQ.id, hardQ.id];

    const { data: quiz, error: quizErr } = await s.admin.client
      .from('quizzes')
      .insert({
        title: `PointsQuiz-${run}`,
        subject_id: s.subjectId,
        grade_id: s.gradeId,
      })
      .select('id')
      .single();
    if (quizErr) throw quizErr;

    const initialItems = itemsWithPoints(questions!, orderedIds);
    const { error: insErr } = await s.admin.client.from('quiz_questions').insert(
      initialItems.map((item, position) => ({
        quiz_id: quiz.id,
        question_id: item.questionId,
        position,
        points: item.points,
      })),
    );
    if (insErr) throw insErr;

    const { data: storedInitial, error: readInitialErr } = await s.admin.client
      .from('quiz_questions')
      .select('question_id, points, position')
      .eq('quiz_id', quiz.id)
      .order('position');
    if (readInitialErr) throw readInitialErr;
    expect(storedInitial.map((row) => Number(row.points))).toEqual([1, 2, 3]);

    // Change the first question's difficulty from easy to hard and re-save
    const { error: updErr } = await s.admin.client
      .from('questions')
      .update({ difficulty: 'hard' })
      .eq('id', easyQ.id);
    if (updErr) throw updErr;

    const { data: refreshedRows, error: refErr } = await s.admin.client
      .from('questions')
      .select('id, difficulty')
      .in('id', orderedIds);
    if (refErr) throw refErr;

    const { error: delErr } = await s.admin.client
      .from('quiz_questions')
      .delete()
      .eq('quiz_id', quiz.id);
    if (delErr) throw delErr;

    const updatedItems = itemsWithPoints(refreshedRows!, orderedIds);
    const { error: reInsErr } = await s.admin.client.from('quiz_questions').insert(
      updatedItems.map((item, position) => ({
        quiz_id: quiz.id,
        question_id: item.questionId,
        position,
        points: item.points,
      })),
    );
    if (reInsErr) throw reInsErr;

    const { data: storedUpdated, error: readUpdatedErr } = await s.admin.client
      .from('quiz_questions')
      .select('question_id, points, position')
      .eq('quiz_id', quiz.id)
      .order('position');
    if (readUpdatedErr) throw readUpdatedErr;
    expect(storedUpdated.map((row) => Number(row.points))).toEqual([3, 2, 3]);
  });
});
