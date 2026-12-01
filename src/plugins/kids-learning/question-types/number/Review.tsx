'use client';

import type { GradeResult } from '@/plugins/kids-learning/question-types';
import { AnswerBlocks } from '../components/AnswerBlocks';
import { reviewTone } from '../lib/reviewTone';
import type { NumberAnswer, NumberContent, NumberResponse } from './schema';

export function Review({
  content,
  answer,
  response,
  result,
}: {
  content: NumberContent;
  answer: NumberAnswer;
  response: NumberResponse | undefined;
  result: GradeResult | undefined;
}) {
  const tone = reviewTone(response !== undefined, result);
  const unit = content.unit ? ` ${content.unit}` : '';
  const kid = response !== undefined ? `${response.value}${unit}` : null;
  const tolerance = answer.tolerance > 0 ? ` ± ${answer.tolerance}` : '';
  const correct = `${answer.value}${tolerance}${unit}`;

  return <AnswerBlocks tone={tone} kid={kid} correct={correct} />;
}
