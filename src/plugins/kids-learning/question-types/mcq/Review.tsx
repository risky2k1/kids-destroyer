'use client';

import type { GradeResult } from '@/plugins/kids-learning/question-types';
import { AnswerBlocks } from '../components/AnswerBlocks';
import { reviewTone } from '../lib/reviewTone';
import type { McqAnswer, McqContent, McqResponse } from './schema';

export function Review({
  content,
  answer,
  response,
  result,
}: {
  content: McqContent;
  answer: McqAnswer;
  response: McqResponse | undefined;
  result: GradeResult | undefined;
}) {
  const tone = reviewTone(response !== undefined, result);
  const selected = response?.selected ?? [];

  const kid =
    selected.length > 0 ? (
      <ul className="flex flex-col gap-1">
        {selected.map((index) => (
          <li key={index}>{content.options[index] ?? `Phương án ${index + 1}`}</li>
        ))}
      </ul>
    ) : (
      <p className="italic">Không chọn phương án nào</p>
    );

  const correct = (
    <ul className="flex flex-col gap-1">
      {answer.correct.map((index) => (
        <li key={index}>{content.options[index] ?? `Phương án ${index + 1}`}</li>
      ))}
    </ul>
  );

  return <AnswerBlocks tone={tone} kid={kid} correct={correct} />;
}
