import 'server-only';
import type { Difficulty } from '@/plugins/kids-learning/question-bank';
import { parseDifficulty, questionImageUrl } from '@/plugins/kids-learning/question-bank/server';
import { getPlugin } from '@/plugins/kids-learning/question-types';
import { createClient } from '@/core/supabase/server';
import { isQuizLocked } from './lib/lock';

const LIST =
  'id, title, subject_id, grade_id, origin, created_by, subjects!quizzes_subject_id_fkey(name), grades!quizzes_grade_id_fkey(name), quiz_questions(points)';

const DETAIL =
  'id, title, subject_id, grade_id, created_by, quiz_questions(position, question_id, questions!quiz_questions_question_id_fkey(prompt, type, topic_id, difficulty))';

type Named = { name: string } | { name: string }[] | null;

const oneName = (value: Named) => {
  if (!value) return '';
  return Array.isArray(value) ? (value[0]?.name ?? '') : value.name;
};

export type QuizSummary = {
  id: string;
  title: string;
  subjectId: string;
  gradeId: string;
  subjectName: string;
  gradeName: string;
  questionCount: number;
  totalPoints: number;
  origin: 'system' | 'parent';
  mine: boolean;
};

type ListRow = {
  id: string;
  title: string;
  subject_id: string;
  grade_id: string;
  origin: string;
  created_by: string;
  subjects: Named;
  grades: Named;
  quiz_questions: { points: number }[] | null;
};

export async function listQuizzes(): Promise<QuizSummary[]> {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  const uid = auth.user?.id ?? '';
  const { data } = await sb
    .from('quizzes')
    .select(LIST)
    .is('archived_at', null)
    .order('created_at', { ascending: false });
  return ((data ?? []) as ListRow[]).map((row) => {
    const points = (row.quiz_questions ?? []).map((item) => Number(item.points));
    return {
      id: row.id,
      title: row.title,
      subjectId: row.subject_id,
      gradeId: row.grade_id,
      subjectName: oneName(row.subjects),
      gradeName: oneName(row.grades),
      questionCount: points.length,
      totalPoints: points.reduce((sum, value) => sum + value, 0),
      origin: row.origin === 'parent' ? 'parent' : 'system',
      mine: row.created_by === uid,
    };
  });
}

type QuestionRelItem = {
  prompt: string;
  type: string;
  topic_id: string | null;
  difficulty: string;
};
type QuestionRel = QuestionRelItem | QuestionRelItem[] | null;

type DetailRow = {
  id: string;
  title: string;
  subject_id: string;
  grade_id: string;
  created_by: string;
  quiz_questions:
    | {
        position: number;
        question_id: string;
        questions: QuestionRel;
      }[]
    | null;
};

const oneQuestion = (value: QuestionRel) => {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
};

export async function getQuiz(id: string) {
  const sb = await createClient();
  const { data, error } = await sb.from('quizzes').select(DETAIL).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as DetailRow;
  const items = (row.quiz_questions ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .flatMap((item) => {
      const question = oneQuestion(item.questions);
      if (!question) return [];
      return [
        {
          questionId: item.question_id,
          prompt: question.prompt,
          type: question.type,
          typeName: getPlugin(question.type)?.name ?? question.type,
          topicId: question.topic_id,
          difficulty: parseDifficulty(question.difficulty),
        },
      ];
    });
  return {
    id: row.id,
    title: row.title,
    subjectId: row.subject_id,
    gradeId: row.grade_id,
    createdBy: row.created_by,
    locked: await isQuizLocked(sb, id),
    items,
  };
}

export type QuizDetail = NonNullable<Awaited<ReturnType<typeof getQuiz>>>;

const PREVIEW =
  'id, title, subjects!quizzes_subject_id_fkey(name), grades!quizzes_grade_id_fkey(name), quiz_questions(position, points, question_id, questions!quiz_questions_question_id_fkey(type, prompt, difficulty, image_path, content, answer))';

type PreviewQuestion = {
  type: string;
  prompt: string;
  difficulty: string;
  image_path: string | null;
  content: unknown;
  answer: unknown;
};

type PreviewRow = {
  id: string;
  title: string;
  subjects: Named;
  grades: Named;
  quiz_questions:
    | {
        position: number;
        points: number;
        question_id: string;
        questions: PreviewQuestion | PreviewQuestion[] | null;
      }[]
    | null;
};

export type QuizPreviewData = {
  id: string;
  title: string;
  subjectName: string;
  gradeName: string;
  items: {
    questionId: string;
    type: string;
    prompt: string;
    difficulty: Difficulty;
    imageUrl: string | null;
    content: unknown;
    answer: unknown;
    points: number;
  }[];
};

export async function getQuizPreview(id: string): Promise<QuizPreviewData | null> {
  const sb = await createClient();
  const { data, error } = await sb.from('quizzes').select(PREVIEW).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as PreviewRow;
  const items = (row.quiz_questions ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .flatMap((item) => {
      const question = Array.isArray(item.questions) ? item.questions[0] : item.questions;
      if (!question) return [];
      return [
        {
          questionId: item.question_id,
          type: question.type,
          prompt: question.prompt,
          difficulty: parseDifficulty(question.difficulty),
          imageUrl: questionImageUrl(question.image_path),
          content: question.content,
          answer: question.answer,
          points: Number(item.points),
        },
      ];
    });
  return {
    id: row.id,
    title: row.title,
    subjectName: oneName(row.subjects),
    gradeName: oneName(row.grades),
    items,
  };
}
