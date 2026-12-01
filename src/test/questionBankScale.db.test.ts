import { beforeAll, describe, expect, it } from 'vitest';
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
