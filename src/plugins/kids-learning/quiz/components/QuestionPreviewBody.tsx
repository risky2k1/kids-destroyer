'use client';

import type { ComponentType } from 'react';
import { difficultyLabel } from '@/plugins/kids-learning/question-bank';
import { getPlugin } from '@/plugins/kids-learning/question-types';
import { Badge } from '@/themes/neobrutal/ui/badge';

export type PreviewableQuestion = {
  type: string;
  prompt: string;
  difficulty: string;
  imageUrl: string | null;
  content: unknown;
  answer: unknown;
};

function mcqAnswer(content: unknown, answer: unknown): string | null {
  if (!content || !answer || typeof content !== 'object' || typeof answer !== 'object') return null;
  if (!('options' in content) || !Array.isArray(content.options)) return null;
  if (!('correct' in answer) || !Array.isArray(answer.correct)) return null;
  const options: unknown[] = content.options;
  const text = answer.correct
    .filter((index): index is number => typeof index === 'number')
    .map((index) => options[index])
    .filter((option) => typeof option === 'string' && option.length > 0);
  return text.length > 0 ? `Đáp án: ${text.join(', ')}` : null;
}

/** Shared read-only question preview body for QuizPreview and wizard dialogs. */
export function QuestionPreviewBody({
  question,
  index,
}: {
  question: PreviewableQuestion;
  index?: number;
}) {
  const plugin = getPlugin(question.type);
  const content = plugin?.contentSchema.safeParse(question.content);
  const answer = plugin?.answerSchema.safeParse(question.answer);
  const playable = Boolean(plugin && content?.success && answer?.success);
  const Player = plugin?.Player as
    | ComponentType<{
        content: unknown;
        value: undefined;
        onChange: () => void;
        disabled?: boolean;
      }>
    | undefined;
  const Review = plugin?.Review as
    | ComponentType<{
        content: unknown;
        answer: unknown;
        response: undefined;
        result: undefined;
      }>
    | undefined;
  const mcq =
    question.type === 'mcq' && content?.success && answer?.success
      ? mcqAnswer(content.data, answer.data)
      : null;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-heading">
          {index !== undefined ? `${index + 1}. ` : ''}
          {question.prompt}
        </p>
        <Badge variant="neutral">{difficultyLabel(question.difficulty)}</Badge>
      </div>
      {question.imageUrl ? (
        // Storage host is not configured for next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={question.imageUrl} alt="" className="max-h-60 object-contain" />
      ) : null}
      {playable && Player ? (
        <Player
          content={content?.success ? content.data : question.content}
          value={undefined}
          onChange={() => {}}
          disabled
        />
      ) : null}
      {playable && Review ? (
        <Review
          content={content?.success ? content.data : question.content}
          answer={answer?.success ? answer.data : question.answer}
          response={undefined}
          result={undefined}
        />
      ) : null}
      {mcq ? <p className="text-sm">{mcq}</p> : null}
    </>
  );
}
