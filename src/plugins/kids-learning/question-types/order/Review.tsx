'use client';

import type { GradeResult } from '@/plugins/kids-learning/question-types';
import { AnswerBlocks } from '../components/AnswerBlocks';
import { reviewTone } from '../lib/reviewTone';
import type { OrderAnswer, OrderContent, OrderResponse } from './schema';

export function Review({
  content,
  answer,
  response,
  result,
}: {
  content: OrderContent;
  answer: OrderAnswer;
  response: OrderResponse | undefined;
  result: GradeResult | undefined;
}) {
  const tone = reviewTone(response !== undefined, result);

  const kid = (
    <ol className="flex list-inside list-decimal flex-col gap-1">
      {(response?.order ?? []).map((itemIdx, pos) => (
        <li key={pos}>{content.items[itemIdx] ?? ''}</li>
      ))}
    </ol>
  );

  const correct = (
    <ol className="flex list-inside list-decimal flex-col gap-1">
      {answer.order.map((itemIdx, pos) => (
        <li key={pos}>{content.items[itemIdx] ?? ''}</li>
      ))}
    </ol>
  );

  return <AnswerBlocks tone={tone} kid={kid} correct={correct} />;
}
