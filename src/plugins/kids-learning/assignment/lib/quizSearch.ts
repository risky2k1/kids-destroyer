import { z } from 'zod';

export const QUIZ_SEARCH_PAGE_SIZE = 20;

export const quizSearchInput = z.object({
  subjectId: z.uuid().optional(),
  gradeIds: z.array(z.uuid()).max(10).default([]),
  q: z.string().trim().max(100).default(''),
  page: z.number().int().min(1).default(1),
});

export type QuizSearchInput = z.infer<typeof quizSearchInput>;

export type AssignableQuiz = {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  questionCount: number;
  origin: 'system' | 'parent';
};

export type QuizSearchResult = {
  rows: AssignableQuiz[];
  total: number;
  page: number;
  totalPages: number;
};
