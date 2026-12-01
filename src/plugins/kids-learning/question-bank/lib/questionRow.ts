import type { Difficulty } from './difficulty';

export type QuestionSummary = {
  id: string;
  prompt: string;
  type: string;
  typeName: string;
  subjectId: string;
  gradeId: string;
  topicId: string | null;
  subjectName: string;
  gradeName: string;
  topicName: string;
  difficulty: Difficulty;
  origin: 'system' | 'parent';
  createdBy: string;
  createdAt: string;
};

export type QuestionPreviewData = {
  id: string;
  prompt: string;
  type: string;
  typeName: string;
  difficulty: Difficulty;
  topicName: string;
  imageUrl: string | null;
  content: unknown;
  answer: unknown;
};
