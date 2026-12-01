'use client';

import type { GradeResult } from '@/plugins/kids-learning/question-types';
import { AnswerBlocks } from '../components/AnswerBlocks';
import { reviewTone } from '../lib/reviewTone';
import type { MatchAnswer, MatchContent, MatchResponse } from './schema';

export function Review({
  content,
  answer,
  response,
  result,
}: {
  content: MatchContent;
  answer: MatchAnswer;
  response: MatchResponse | undefined;
  result: GradeResult | undefined;
}) {
  const tone = reviewTone(response !== undefined, result);

  const kid = (
    <ul className="flex flex-col gap-1">
      {content.left.map((leftItem, i) => {
        const kidRightIdx = response?.pairs?.[i];
        const correctRightIdx = answer.pairs[i];
        const isCorrect =
          kidRightIdx !== undefined && kidRightIdx !== null && kidRightIdx === correctRightIdx;
        const kidChosenText =
          kidRightIdx !== undefined && kidRightIdx !== null
            ? (content.right[kidRightIdx] ?? 'Không rõ')
            : 'Chưa chọn';

        return (
          <li key={i}>
            {isCorrect ? '✓' : '✗'} {leftItem} → {kidChosenText}
          </li>
        );
      })}
    </ul>
  );

  const correct = (
    <ul className="flex flex-col gap-1">
      {content.left.map((leftItem, i) => {
        const correctRightIdx = answer.pairs[i];
        const correctText =
          correctRightIdx !== undefined && correctRightIdx !== null
            ? (content.right[correctRightIdx] ?? '')
            : '';

        return (
          <li key={i}>
            {leftItem} → {correctText}
          </li>
        );
      })}
    </ul>
  );

  return <AnswerBlocks tone={tone} kid={kid} correct={correct} />;
}
