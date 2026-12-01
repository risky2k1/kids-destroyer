'use client';

import type { ComponentType } from 'react';
import {
  difficultyLabel,
  difficultyTone,
  parseDifficulty,
} from '@/plugins/kids-learning/question-bank';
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

/** Shared read-only question preview body for QuizPreview and wizard dialogs. */
export function QuestionPreviewBody({
  question,
  index,
  points,
}: {
  question: PreviewableQuestion;
  index?: number;
  points?: number;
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

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-heading">
          {index !== undefined ? `${index + 1}. ` : ''}
          {question.prompt}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant={difficultyTone(parseDifficulty(question.difficulty))}>
            {difficultyLabel(question.difficulty)}
          </Badge>
          {points !== undefined ? <Badge variant="muted">{points} điểm</Badge> : null}
        </div>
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
    </>
  );
}
