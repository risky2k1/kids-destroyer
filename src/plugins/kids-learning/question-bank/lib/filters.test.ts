import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAGE_SIZE,
  buildQuestionFilterQuery,
  escapeLikePattern,
  parseQuestionFilter,
} from './filters';

const VALID_UUID_1 = '11111111-1111-4111-8111-111111111111';
const VALID_UUID_2 = '22222222-2222-4222-8222-222222222222';
const VALID_UUID_3 = '33333333-3333-4333-8333-333333333333';

describe('parseQuestionFilter', () => {
  it('returns defaults for empty input', () => {
    expect(parseQuestionFilter({})).toEqual({
      q: '',
      subjectId: '',
      gradeId: '',
      topicId: '',
      type: '',
      difficulty: '',
      origin: '',
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
    });
  });

  it('clamps invalid or non-positive page values to 1', () => {
    expect(parseQuestionFilter({ page: '0' }).page).toBe(1);
    expect(parseQuestionFilter({ page: 'abc' }).page).toBe(1);
    expect(parseQuestionFilter({ page: '-5' }).page).toBe(1);
    expect(parseQuestionFilter({ page: '1.5' }).page).toBe(1);
    expect(parseQuestionFilter({ page: '2abc' }).page).toBe(1);
    expect(parseQuestionFilter({ page: '3' }).page).toBe(3);
  });

  it('strips invalid UUIDs for subject, grade, and topic to empty string', () => {
    const parsed = parseQuestionFilter({
      subject: 'not-a-uuid',
      grade: '123',
      topic: 'DROP TABLE questions;',
    });
    expect(parsed.subjectId).toBe('');
    expect(parsed.gradeId).toBe('');
    expect(parsed.topicId).toBe('');

    const valid = parseQuestionFilter({
      subject: VALID_UUID_1,
      grade: VALID_UUID_2,
      topic: VALID_UUID_3,
    });
    expect(valid.subjectId).toBe(VALID_UUID_1);
    expect(valid.gradeId).toBe(VALID_UUID_2);
    expect(valid.topicId).toBe(VALID_UUID_3);
  });

  it('strips invalid difficulty and origin values to empty string', () => {
    expect(parseQuestionFilter({ difficulty: 'extreme', origin: 'other' })).toMatchObject({
      difficulty: '',
      origin: '',
    });

    expect(parseQuestionFilter({ difficulty: 'hard', origin: 'mine' })).toMatchObject({
      difficulty: 'hard',
      origin: 'mine',
    });

    expect(parseQuestionFilter({ difficulty: 'easy', origin: 'system' })).toMatchObject({
      difficulty: 'easy',
      origin: 'system',
    });

    expect(parseQuestionFilter({ difficulty: 'medium', origin: 'parent' })).toMatchObject({
      difficulty: 'medium',
      origin: 'parent',
    });
  });

  it('trims q and type and respects custom pageSize', () => {
    const parsed = parseQuestionFilter({ q: '  phép cộng  ', type: ' mcq ' }, 10);
    expect(parsed.q).toBe('phép cộng');
    expect(parsed.type).toBe('mcq');
    expect(parsed.pageSize).toBe(10);
  });

  it('falls back to DEFAULT_PAGE_SIZE for invalid pageSize values', () => {
    expect(parseQuestionFilter({}, 0).pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect(parseQuestionFilter({}, -1).pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect(parseQuestionFilter({}, 1.5).pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect(parseQuestionFilter({}, Number.NaN).pageSize).toBe(DEFAULT_PAGE_SIZE);
  });
});

describe('escapeLikePattern', () => {
  it('escapes %, _, and \\ for Postgres ILIKE', () => {
    expect(escapeLikePattern('50% _a\\b')).toBe('50\\% \\_a\\\\b');
    expect(escapeLikePattern('%%%')).toBe('\\%\\%\\%');
    expect(escapeLikePattern('hello world')).toBe('hello world');
  });
});

describe('buildQuestionFilterQuery', () => {
  it('omits empty values and page === 1', () => {
    expect(
      buildQuestionFilterQuery({
        q: '   ',
        subjectId: '',
        gradeId: '',
        topicId: '',
        type: '',
        difficulty: '',
        origin: '',
        page: 1,
        pageSize: DEFAULT_PAGE_SIZE,
      }),
    ).toBe('');
  });

  it('serializes active filters and preserves page > 1', () => {
    const qs = buildQuestionFilterQuery({
      q: 'toán',
      subjectId: VALID_UUID_1,
      gradeId: VALID_UUID_2,
      topicId: VALID_UUID_3,
      type: 'mcq',
      difficulty: 'hard',
      origin: 'system',
      page: 3,
      pageSize: 25,
    });
    const params = new URLSearchParams(qs);
    expect(params.get('q')).toBe('toán');
    expect(params.get('subject')).toBe(VALID_UUID_1);
    expect(params.get('grade')).toBe(VALID_UUID_2);
    expect(params.get('topic')).toBe(VALID_UUID_3);
    expect(params.get('type')).toBe('mcq');
    expect(params.get('difficulty')).toBe('hard');
    expect(params.get('origin')).toBe('system');
    expect(params.get('page')).toBe('3');
    expect(params.has('pageSize')).toBe(false);
  });

  it('omits page when reset to 1 on filter change', () => {
    const prev = parseQuestionFilter({ subject: VALID_UUID_1, page: '4' });
    const qs = buildQuestionFilterQuery({ ...prev, difficulty: 'easy', page: 1 });
    const params = new URLSearchParams(qs);
    expect(params.get('subject')).toBe(VALID_UUID_1);
    expect(params.get('difficulty')).toBe('easy');
    expect(params.has('page')).toBe(false);
  });
});
