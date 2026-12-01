import { beforeAll, describe, expect, it, vi } from 'vitest';
import { quizSearchInput } from '@/plugins/kids-learning/assignment/lib/quizSearch';
import { searchAssignableQuizzes } from '@/plugins/kids-learning/assignment/queries';
import { adminClient, seedTwoFamilies } from './db';

vi.mock('server-only', () => ({}));

let s: Awaited<ReturnType<typeof seedTwoFamilies>>;
let gradeBId = '';
let quizAId = '';
let quizBId = '';
let quizArchivedId = '';
const run = Math.random().toString(36).slice(2, 8);

beforeAll(async () => {
  s = await seedTwoFamilies();
  const admin = adminClient();

  const { data: otherGrade, error: gErr } = await admin
    .from('grades')
    .select('id')
    .neq('id', s.gradeId)
    .order('sort')
    .limit(1)
    .single();
  if (gErr) throw gErr;
  gradeBId = otherGrade.id;

  const { data: quizzes, error: qErr } = await s.parentA.client
    .from('quizzes')
    .insert([
      {
        title: `QuizA-${run} 100%`,
        subject_id: s.subjectId,
        grade_id: s.gradeId,
      },
      {
        title: `QuizB-${run}`,
        subject_id: s.subjectId,
        grade_id: gradeBId,
      },
      {
        title: `QuizArchived-${run}`,
        subject_id: s.subjectId,
        grade_id: s.gradeId,
        archived_at: new Date().toISOString(),
      },
    ])
    .select('id, title');
  if (qErr) throw qErr;

  quizAId = quizzes.find((q) => q.title.startsWith('QuizA-'))!.id;
  quizBId = quizzes.find((q) => q.title.startsWith('QuizB-'))!.id;
  quizArchivedId = quizzes.find((q) => q.title.startsWith('QuizArchived-'))!.id;
});

describe('searchAssignableQuizzes', () => {
  it('filters by gradeIds and never returns archived quizzes', async () => {
    const res = await searchAssignableQuizzes(
      s.parentA.client,
      quizSearchInput.parse({ gradeIds: [s.gradeId], q: run }),
    );
    expect(res.total).toBe(1);
    expect(res.page).toBe(1);
    expect(res.totalPages).toBe(1);
    expect(res.rows.map((r) => r.id)).toEqual([quizAId]);
    expect(res.rows[0]).toMatchObject({
      id: quizAId,
      subjectId: s.subjectId,
      gradeId: s.gradeId,
      questionCount: 0,
      origin: 'parent',
    });
    expect(res.rows[0]?.subjectName).toBeTruthy();
    expect(res.rows[0]?.gradeName).toBeTruthy();
  });

  it('returns non-archived quizzes across grades when gradeIds is empty', async () => {
    const res = await searchAssignableQuizzes(
      s.parentA.client,
      quizSearchInput.parse({ q: run }),
    );
    const ids = res.rows.map((r) => r.id);
    expect(res.total).toBe(2);
    expect(ids).toContain(quizAId);
    expect(ids).toContain(quizBId);
    expect(ids).not.toContain(quizArchivedId);
  });

  it('treats %, _, , and ( literally in search query without PostgREST error', async () => {
    const emptyWildcard = await searchAssignableQuizzes(
      s.parentA.client,
      quizSearchInput.parse({ q: '50%_' }),
    );
    expect(emptyWildcard.rows).toEqual([]);
    expect(emptyWildcard.total).toBe(0);

    const specialChars = await searchAssignableQuizzes(
      s.parentA.client,
      quizSearchInput.parse({ q: `${run},(_` }),
    );
    expect(specialChars.rows).toEqual([]);

    const literalPercent = await searchAssignableQuizzes(
      s.parentA.client,
      quizSearchInput.parse({ q: `${run} 100%` }),
    );
    expect(literalPercent.rows.map((r) => r.id)).toEqual([quizAId]);
  });

  it('clamps page beyond totalPages to the last page', async () => {
    const res = await searchAssignableQuizzes(
      s.parentA.client,
      quizSearchInput.parse({ gradeIds: [s.gradeId], q: run, page: 99 }),
    );
    expect(res.total).toBe(1);
    expect(res.totalPages).toBe(1);
    expect(res.page).toBe(1);
    expect(res.rows.map((r) => r.id)).toEqual([quizAId]);
  });
});
