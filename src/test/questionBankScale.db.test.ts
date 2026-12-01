import { beforeAll, describe, expect, it } from 'vitest';
import { filterEligibleQuestionIds } from '@/plugins/kids-learning/question-bank/lib/bulk';
import {
  canReadQuestionInScope,
  scopeFilter,
} from '@/plugins/kids-learning/question-bank/lib/scope';
import { adminClient, anonClient, seedTwoFamilies } from './db';

let s: Awaited<ReturnType<typeof seedTwoFamilies>>;
let subjectId: string;
let gradeId: string;
let topicAId: string;
let topicBId: string;

const sysIds: {
  easyMcqTopicA: string;
  mediumFillTopicA: string;
  hardMcqTopicB: string;
  pctQuery: string;
  underscoreQuery: string;
  nonMatchingDigits: string;
  archived: string;
} = {
  easyMcqTopicA: '',
  mediumFillTopicA: '',
  hardMcqTopicB: '',
  pctQuery: '',
  underscoreQuery: '',
  nonMatchingDigits: '',
  archived: '',
};

let parentAQuestionId = '';
let parentBQuestionId = '';

beforeAll(async () => {
  s = await seedTwoFamilies();
  const admin = adminClient();
  const run = Math.random().toString(36).slice(2, 8);

  const sub = await admin
    .from('subjects')
    .insert({ name: `ScaleSub-${run}`, sort: 99 })
    .select('id')
    .single();
  if (sub.error) throw sub.error;
  subjectId = sub.data.id;

  const grd = await admin
    .from('grades')
    .insert({ name: `ScaleGrade-${run}`, sort: 99 })
    .select('id')
    .single();
  if (grd.error) throw grd.error;
  gradeId = grd.data.id;

  const topics = await admin
    .from('topics')
    .insert([
      { subject_id: subjectId, grade_id: gradeId, name: `TopicA-${run}` },
      { subject_id: subjectId, grade_id: gradeId, name: `TopicB-${run}` },
    ])
    .select('id, name');
  if (topics.error) throw topics.error;
  topicAId = topics.data.find((t) => t.name.startsWith('TopicA-'))!.id;
  topicBId = topics.data.find((t) => t.name.startsWith('TopicB-'))!.id;

  const insertedSys = await s.admin.client
    .from('questions')
    .insert([
      {
        type: 'mcq',
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: topicAId,
        difficulty: 'easy',
        prompt: 'sys easy mcq topicA',
      },
      {
        type: 'mcq',
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: topicBId,
        difficulty: 'hard',
        prompt: 'sys hard mcq topicB',
      },
      {
        type: 'number',
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: topicAId,
        difficulty: 'medium',
        prompt: 'Đạt 100% điểm số',
      },
      {
        type: 'number',
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: topicAId,
        difficulty: 'medium',
        prompt: 'Biến a_b trong bài',
      },
      {
        type: 'number',
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: topicAId,
        difficulty: 'medium',
        prompt: 'Đạt 1000 điểm và axb',
      },
      {
        type: 'mcq',
        subject_id: subjectId,
        grade_id: gradeId,
        topic_id: topicAId,
        difficulty: 'easy',
        prompt: 'archived question',
        archived_at: new Date().toISOString(),
      },
    ])
    .select('id, prompt');
  if (insertedSys.error) throw insertedSys.error;

  const insertedDefault = await s.admin.client
    .from('questions')
    .insert({
      type: 'fill',
      subject_id: subjectId,
      grade_id: gradeId,
      topic_id: topicAId,
      prompt: 'sys default medium fill topicA',
    })
    .select('id')
    .single();
  if (insertedDefault.error) throw insertedDefault.error;

  const byPrompt = (prefix: string) =>
    insertedSys.data.find((q) => q.prompt.startsWith(prefix))!.id;
  sysIds.easyMcqTopicA = byPrompt('sys easy');
  sysIds.mediumFillTopicA = insertedDefault.data.id;
  sysIds.hardMcqTopicB = byPrompt('sys hard');
  sysIds.pctQuery = byPrompt('Đạt 100%');
  sysIds.underscoreQuery = byPrompt('Biến a_b');
  sysIds.nonMatchingDigits = byPrompt('Đạt 1000');
  sysIds.archived = byPrompt('archived');

  const qA = await s.parentA.client
    .from('questions')
    .insert({
      type: 'mcq',
      subject_id: subjectId,
      grade_id: gradeId,
      topic_id: topicAId,
      difficulty: 'easy',
      prompt: 'parentA private easy',
    })
    .select('id')
    .single();
  if (qA.error) throw qA.error;
  parentAQuestionId = qA.data.id;

  const qB = await s.parentB.client
    .from('questions')
    .insert({
      type: 'mcq',
      subject_id: subjectId,
      grade_id: gradeId,
      topic_id: topicAId,
      difficulty: 'easy',
      prompt: 'parentB private easy',
    })
    .select('id')
    .single();
  if (qB.error) throw qB.error;
  parentBQuestionId = qB.data.id;
});

describe('question bank scale migration & RPCs', () => {
  it('difficulty defaults to medium and rejects invalid values', async () => {
    const defRow = await s.admin.client
      .from('questions')
      .select('difficulty')
      .eq('id', sysIds.mediumFillTopicA)
      .single();
    expect(defRow.error).toBeNull();
    expect(defRow.data?.difficulty).toBe('medium');

    const bad = await s.admin.client
      .from('questions')
      .insert({
        type: 'mcq',
        subject_id: subjectId,
        grade_id: gradeId,
        prompt: 'bad difficulty',
        difficulty: 'invalid',
      })
      .select('id');
    expect(bad.error).not.toBeNull();
  });

  it('count_matching_questions filters non-archived rows, excludes ids, and escapes ILIKE wildcards', async () => {
    // 6 non-archived system rows total for this subject+grade
    const totalSys = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'system',
    });
    expect(totalSys.error).toBeNull();
    expect(totalSys.data).toBe(6);

    // Filter by topic, type, difficulty and exclude one id
    const filtered = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_topic_id: topicAId,
      p_type: 'mcq',
      p_difficulty: 'easy',
      p_scope: 'system',
      p_exclude_ids: [sysIds.easyMcqTopicA],
    });
    expect(filtered.error).toBeNull();
    expect(filtered.data).toBe(0);

    // Exclude none -> matches sysIds.easyMcqTopicA (archived excluded)
    const easyTopicA = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_topic_id: topicAId,
      p_type: 'mcq',
      p_difficulty: 'easy',
      p_scope: 'system',
    });
    expect(easyTopicA.error).toBeNull();
    expect(easyTopicA.data).toBe(1);

    // Escaped % and _ in p_query must not act as wildcards
    const pctMatch = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'system',
      p_query: '100%',
    });
    expect(pctMatch.error).toBeNull();
    expect(pctMatch.data).toBe(1);

    const underscoreMatch = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'system',
      p_query: 'a_b',
    });
    expect(underscoreMatch.error).toBeNull();
    expect(underscoreMatch.data).toBe(1);
  });

  it('pick_random_questions respects filters, exclusions, limit clamping, and returns distinct rows', async () => {
    const picked = await s.admin.client.rpc('pick_random_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_topic_id: topicBId,
      p_type: 'mcq',
      p_difficulty: 'hard',
      p_scope: 'system',
      p_limit: 5,
    });
    expect(picked.error).toBeNull();
    expect(picked.data).toHaveLength(1);
    expect(picked.data![0]).toMatchObject({
      id: sysIds.hardMcqTopicB,
      type: 'mcq',
      difficulty: 'hard',
      topic_id: topicBId,
    });

    // Excluding that row returns empty
    const empty = await s.admin.client.rpc('pick_random_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_topic_id: topicBId,
      p_type: 'mcq',
      p_difficulty: 'hard',
      p_scope: 'system',
      p_exclude_ids: [sysIds.hardMcqTopicB],
      p_limit: 5,
    });
    expect(empty.error).toBeNull();
    expect(empty.data).toEqual([]);

    // p_limit <= 0 clamps to 1
    const clampedMin = await s.admin.client.rpc('pick_random_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'system',
      p_limit: 0,
    });
    expect(clampedMin.error).toBeNull();
    expect(clampedMin.data).toHaveLength(1);
  });

  it('enforces has_permission(questions.manage) for all and parent scopes', async () => {
    // Admin sees all (6 system + 2 parent = 8) and parent (2)
    const adminAll = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'all',
    });
    expect(adminAll.error).toBeNull();
    expect(adminAll.data).toBe(8);

    const adminParent = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'parent',
    });
    expect(adminParent.error).toBeNull();
    expect(adminParent.data).toBe(2);

    // ParentA calling with 'all' or 'parent' is coerced to 'systemOrMine' (6 system + 1 own = 7)
    for (const scope of ['all', 'parent', 'systemOrMine']) {
      const cnt = await s.parentA.client.rpc('count_matching_questions', {
        p_subject_id: subjectId,
        p_grade_id: gradeId,
        p_scope: scope,
      });
      expect(cnt.error).toBeNull();
      expect(cnt.data).toBe(7);

      const picked = await s.parentA.client.rpc('pick_random_questions', {
        p_subject_id: subjectId,
        p_grade_id: gradeId,
        p_scope: scope,
        p_limit: 50,
      });
      expect(picked.error).toBeNull();
      const ids = picked.data!.map((r) => r.id);
      expect(ids).toHaveLength(7);
      expect(ids).toContain(parentAQuestionId);
      expect(ids).not.toContain(parentBQuestionId);
    }

    // ParentA calling with 'mine' sees only their 1 question
    const mine = await s.parentA.client.rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
      p_scope: 'mine',
    });
    expect(mine.error).toBeNull();
    expect(mine.data).toBe(1);

    // Anon cannot call either RPC
    const anonCount = await anonClient().rpc('count_matching_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
    });
    expect(anonCount.error).not.toBeNull();

    const anonPick = await anonClient().rpc('pick_random_questions', {
      p_subject_id: subjectId,
      p_grade_id: gradeId,
    });
    expect(anonPick.error).not.toBeNull();
  });

  it('enforces systemOrMine parity via scopeFilter and canReadQuestionInScope', async () => {
    const { data: listRows, error: listErr } = await s.parentA.client
      .from('questions')
      .select('id, origin, created_by')
      .is('archived_at', null)
      .eq('subject_id', subjectId)
      .eq('grade_id', gradeId)
      .or(scopeFilter(s.parentA.id));
    expect(listErr).toBeNull();

    const listIds = (listRows ?? []).map((r) => r.id);
    expect(listIds).toContain(sysIds.easyMcqTopicA);
    expect(listIds).toContain(parentAQuestionId);
    expect(listIds).not.toContain(parentBQuestionId);
    expect(listIds).not.toContain(sysIds.archived);

    const { data: targetRows, error: targetErr } = await adminClient()
      .from('questions')
      .select('id, origin, created_by')
      .in('id', [sysIds.easyMcqTopicA, parentAQuestionId, parentBQuestionId]);
    expect(targetErr).toBeNull();

    const byId = new Map((targetRows ?? []).map((r) => [r.id, r]));
    const sysRow = byId.get(sysIds.easyMcqTopicA)!;
    const ownRow = byId.get(parentAQuestionId)!;
    const otherRow = byId.get(parentBQuestionId)!;

    expect(
      canReadQuestionInScope(
        { origin: sysRow.origin, createdBy: sysRow.created_by },
        s.parentA.id,
        'systemOrMine',
      ),
    ).toBe(true);
    expect(
      canReadQuestionInScope(
        { origin: ownRow.origin, createdBy: ownRow.created_by },
        s.parentA.id,
        'systemOrMine',
      ),
    ).toBe(true);
    expect(
      canReadQuestionInScope(
        { origin: otherRow.origin, createdBy: otherRow.created_by },
        s.parentA.id,
        'systemOrMine',
      ),
    ).toBe(false);
    expect(
      canReadQuestionInScope(
        { origin: sysRow.origin, createdBy: sysRow.created_by },
        null,
        'systemOrMine',
      ),
    ).toBe(false);
  });

  it('handles > 500 matching rows via UUID pivot wrap-around without duplicates and clamps limit to 50', async () => {
    const admin = adminClient();
    const run = Math.random().toString(36).slice(2, 8);
    const sub = await admin
      .from('subjects')
      .insert({ name: `BulkSub-${run}`, sort: 100 })
      .select('id')
      .single();
    if (sub.error) throw sub.error;
    const grd = await admin
      .from('grades')
      .insert({ name: `BulkGrade-${run}`, sort: 100 })
      .select('id')
      .single();
    if (grd.error) throw grd.error;

    const bulkRows = Array.from({ length: 520 }, (_, i) => ({
      type: 'mcq',
      subject_id: sub.data.id,
      grade_id: grd.data.id,
      difficulty: 'medium',
      origin: 'system',
      created_by: s.admin.id,
      prompt: `Bulk Q ${i}`,
    }));
    const ins = await admin.from('questions').insert(bulkRows);
    expect(ins.error).toBeNull();

    const countRes = await s.admin.client.rpc('count_matching_questions', {
      p_subject_id: sub.data.id,
      p_grade_id: grd.data.id,
      p_scope: 'system',
    });
    expect(countRes.error).toBeNull();
    expect(countRes.data).toBe(520);

    // Clamp limit > 50 down to 50 and verify distinct rows across repeated pivot seeks
    for (let attempt = 0; attempt < 5; attempt++) {
      const picked = await s.admin.client.rpc('pick_random_questions', {
        p_subject_id: sub.data.id,
        p_grade_id: grd.data.id,
        p_scope: 'system',
        p_limit: 100,
      });
      expect(picked.error).toBeNull();
      expect(picked.data).toHaveLength(50);
      const uniqueIds = new Set(picked.data!.map((r) => r.id));
      expect(uniqueIds.size).toBe(50);
    }
  });
});

describe('bulk question update DB rules', () => {
  let sub1Id = '';
  let sub2Id = '';
  let grade1Id = '';
  let topicSub1Id = '';
  let ownUnlockedId = '';
  let ownOtherSubId = '';
  let ownLockedId = '';
  let ownArchivedId = '';
  let otherParentId = '';
  let sysUnlockedId = '';

  beforeAll(async () => {
    const admin = adminClient();
    const run = Math.random().toString(36).slice(2, 8);

    const [sub1, sub2, grd] = await Promise.all([
      admin
        .from('subjects')
        .insert({ name: `BulkActSub1-${run}`, sort: 101 })
        .select('id')
        .single(),
      admin
        .from('subjects')
        .insert({ name: `BulkActSub2-${run}`, sort: 102 })
        .select('id')
        .single(),
      admin
        .from('grades')
        .insert({ name: `BulkActGrd-${run}`, sort: 101 })
        .select('id')
        .single(),
    ]);
    if (sub1.error) throw sub1.error;
    if (sub2.error) throw sub2.error;
    if (grd.error) throw grd.error;
    sub1Id = sub1.data.id;
    sub2Id = sub2.data.id;
    grade1Id = grd.data.id;

    const topic = await admin
      .from('topics')
      .insert({ subject_id: sub1Id, grade_id: grade1Id, name: `BulkTopic-${run}` })
      .select('id')
      .single();
    if (topic.error) throw topic.error;
    topicSub1Id = topic.data.id;

    const [qOwn1, qOwnOtherSub, qOwnLocked, qOwnArchived, qOtherParent, qSys] = await Promise.all([
      s.parentA.client
        .from('questions')
        .insert({
          type: 'mcq',
          subject_id: sub1Id,
          grade_id: grade1Id,
          difficulty: 'easy',
          prompt: 'bulk own unlocked',
        })
        .select('id')
        .single(),
      s.parentA.client
        .from('questions')
        .insert({
          type: 'mcq',
          subject_id: sub2Id,
          grade_id: grade1Id,
          difficulty: 'easy',
          prompt: 'bulk own other subject',
        })
        .select('id')
        .single(),
      s.parentA.client
        .from('questions')
        .insert({
          type: 'mcq',
          subject_id: sub1Id,
          grade_id: grade1Id,
          difficulty: 'easy',
          prompt: 'bulk own locked',
        })
        .select('id')
        .single(),
      s.parentA.client
        .from('questions')
        .insert({
          type: 'mcq',
          subject_id: sub1Id,
          grade_id: grade1Id,
          difficulty: 'easy',
          prompt: 'bulk own archived',
          archived_at: new Date().toISOString(),
        })
        .select('id')
        .single(),
      s.parentB.client
        .from('questions')
        .insert({
          type: 'mcq',
          subject_id: sub1Id,
          grade_id: grade1Id,
          difficulty: 'easy',
          prompt: 'bulk other parent',
        })
        .select('id')
        .single(),
      s.admin.client
        .from('questions')
        .insert({
          type: 'mcq',
          subject_id: sub1Id,
          grade_id: grade1Id,
          difficulty: 'easy',
          prompt: 'bulk sys unlocked',
        })
        .select('id')
        .single(),
    ]);
    for (const res of [qOwn1, qOwnOtherSub, qOwnLocked, qOwnArchived, qOtherParent, qSys]) {
      if (res.error) throw res.error;
    }

    ownUnlockedId = qOwn1.data!.id;
    ownOtherSubId = qOwnOtherSub.data!.id;
    ownLockedId = qOwnLocked.data!.id;
    ownArchivedId = qOwnArchived.data!.id;
    otherParentId = qOtherParent.data!.id;
    sysUnlockedId = qSys.data!.id;

    // Lock ownLockedId by attaching it to an assigned quiz
    const quiz = await s.parentA.client
      .from('quizzes')
      .insert({ title: `BulkLockedQuiz-${run}`, subject_id: sub1Id, grade_id: grade1Id })
      .select('id')
      .single();
    if (quiz.error) throw quiz.error;

    const link = await s.parentA.client.from('quiz_questions').insert({
      quiz_id: quiz.data.id,
      question_id: ownLockedId,
      position: 0,
    });
    if (link.error) throw link.error;

    const assign = await s.parentA.client
      .from('assignments')
      .insert({ quiz_id: quiz.data.id, kid_id: s.kidA });
    if (assign.error) throw assign.error;
  });

  it('skips locked, archived, and non-owned questions for parent while updating own unlocked', async () => {
    const requestedIds = [ownUnlockedId, ownLockedId, ownArchivedId, otherParentId, sysUnlockedId];
    const { data: rows, error } = await s.parentA.client
      .from('questions')
      .select('id, subject_id, grade_id, created_by, archived_at')
      .in('id', requestedIds);
    expect(error).toBeNull();

    const lockChecks = await Promise.all(
      (rows ?? []).map(async (r) => {
        const res = await s.parentA.client.rpc('question_in_use', { p_question_id: r.id });
        if (res.error) throw res.error;
        return [r.id, res.data === true] as const;
      }),
    );
    const lockedIds = new Set(lockChecks.filter(([, locked]) => locked).map(([id]) => id));
    expect(lockedIds.has(ownLockedId)).toBe(true);
    expect(lockedIds.has(ownUnlockedId)).toBe(false);

    const eligible = filterEligibleQuestionIds({
      requestedIds,
      rows: (rows ?? []).map((r) => ({
        id: r.id,
        subjectId: r.subject_id,
        gradeId: r.grade_id,
        createdBy: r.created_by,
        archivedAt: r.archived_at,
      })),
      userId: s.parentA.id,
      canManage: false,
      lockedIds,
      op: 'difficulty',
    });
    expect(eligible).toEqual([ownUnlockedId]);

    const upd = await s.parentA.client
      .from('questions')
      .update({ difficulty: 'hard' })
      .in('id', eligible)
      .select('id, difficulty');
    expect(upd.error).toBeNull();
    expect(upd.data).toEqual([{ id: ownUnlockedId, difficulty: 'hard' }]);

    // RLS also blocks parentA from updating parentB or system questions directly
    const rlsBlocked = await s.parentA.client
      .from('questions')
      .update({ difficulty: 'hard' })
      .in('id', [otherParentId, sysUnlockedId])
      .select('id');
    expect(rlsBlocked.data ?? []).toEqual([]);
  });

  it('enforces topic subject_id and grade_id match on bulk topic update and allows clearing topic', async () => {
    const requestedIds = [ownUnlockedId, ownOtherSubId];
    const [{ data: rows }, { data: topicRow }] = await Promise.all([
      s.parentA.client
        .from('questions')
        .select('id, subject_id, grade_id, created_by, archived_at')
        .in('id', requestedIds),
      s.parentA.client.from('topics').select('subject_id, grade_id').eq('id', topicSub1Id).single(),
    ]);

    const eligibleForTopic = filterEligibleQuestionIds({
      requestedIds,
      rows: (rows ?? []).map((r) => ({
        id: r.id,
        subjectId: r.subject_id,
        gradeId: r.grade_id,
        createdBy: r.created_by,
        archivedAt: r.archived_at,
      })),
      userId: s.parentA.id,
      canManage: false,
      lockedIds: new Set(),
      op: 'topic',
      targetTopic: topicRow ? { subjectId: topicRow.subject_id, gradeId: topicRow.grade_id } : null,
    });
    expect(eligibleForTopic).toEqual([ownUnlockedId]);

    const updTopic = await s.parentA.client
      .from('questions')
      .update({ topic_id: topicSub1Id })
      .in('id', eligibleForTopic)
      .select('id, topic_id');
    expect(updTopic.error).toBeNull();
    expect(updTopic.data).toEqual([{ id: ownUnlockedId, topic_id: topicSub1Id }]);

    // Clear topic (topicId = null) applies to both matching and non-matching subjects
    const eligibleForClear = filterEligibleQuestionIds({
      requestedIds,
      rows: (rows ?? []).map((r) => ({
        id: r.id,
        subjectId: r.subject_id,
        gradeId: r.grade_id,
        createdBy: r.created_by,
        archivedAt: r.archived_at,
      })),
      userId: s.parentA.id,
      canManage: false,
      lockedIds: new Set(),
      op: 'topic',
      targetTopic: null,
    });
    expect(eligibleForClear).toEqual([ownUnlockedId, ownOtherSubId]);

    const cleared = await s.parentA.client
      .from('questions')
      .update({ topic_id: null })
      .in('id', eligibleForClear)
      .select('id, topic_id');
    expect(cleared.error).toBeNull();
    expect(cleared.data).toHaveLength(2);
    expect(cleared.data?.every((r) => r.topic_id === null)).toBe(true);
  });

  it('allows admin (questions.manage) to batch update unlocked system and parent questions while skipping locked', async () => {
    const requestedIds = [sysUnlockedId, otherParentId, ownLockedId];
    const { data: rows, error } = await s.admin.client
      .from('questions')
      .select('id, subject_id, grade_id, created_by, archived_at')
      .in('id', requestedIds);
    expect(error).toBeNull();

    const lockChecks = await Promise.all(
      (rows ?? []).map(async (r) => {
        const res = await s.admin.client.rpc('question_in_use', { p_question_id: r.id });
        if (res.error) throw res.error;
        return [r.id, res.data === true] as const;
      }),
    );
    const lockedIds = new Set(lockChecks.filter(([, locked]) => locked).map(([id]) => id));
    expect(lockedIds.has(ownLockedId)).toBe(true);

    const eligible = filterEligibleQuestionIds({
      requestedIds,
      rows: (rows ?? []).map((r) => ({
        id: r.id,
        subjectId: r.subject_id,
        gradeId: r.grade_id,
        createdBy: r.created_by,
        archivedAt: r.archived_at,
      })),
      userId: s.admin.id,
      canManage: true,
      lockedIds,
      op: 'archive',
    });
    expect(eligible).toEqual([sysUnlockedId, otherParentId]);

    const archivedAt = new Date().toISOString();
    const archived = await s.admin.client
      .from('questions')
      .update({ archived_at: archivedAt })
      .in('id', eligible)
      .select('id, archived_at');
    expect(archived.error).toBeNull();
    expect(archived.data).toHaveLength(2);
    expect(archived.data?.every((r) => r.archived_at !== null)).toBe(true);
  });
});
