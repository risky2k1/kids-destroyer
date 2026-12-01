'use client';

import type { GradeResult } from '@/plugins/kids-learning/question-types';
import { AnswerBlocks } from '../components/AnswerBlocks';
import { reviewTone } from '../lib/reviewTone';
import type { FillAnswer, FillContent, FillResponse } from './schema';

export function Review({
  content,
  answer,
  response,
  result,
}: {
  content: FillContent;
  answer: FillAnswer;
  response: FillResponse | undefined;
  result: GradeResult | undefined;
}) {
  const tone = reviewTone(response !== undefined, result);
  const parts = content.text.split('[[]]');
  const blankCount = Math.max(parts.length - 1, 0);

  const kid = (
    <p className="leading-relaxed">
      {parts.map((part, index) => (
        <span key={index}>
          {part}
          {index < blankCount ? (
            <strong className="font-bold">{response?.values[index] || '…'}</strong>
          ) : null}
        </span>
      ))}
    </p>
  );

  const correct = (
    <p className="leading-relaxed">
      {parts.map((part, index) => {
        const accepted = answer.blanks[index] ?? [];
        const [first = '', ...rest] = accepted;
        return (
          <span key={index}>
            {part}
            {index < blankCount ? (
              <>
                <strong className="font-bold">{first}</strong>
                {rest.length > 0 ? <span> (hoặc {rest.join(', ')})</span> : null}
              </>
            ) : null}
          </span>
        );
      })}
    </p>
  );

  return <AnswerBlocks tone={tone} kid={kid} correct={correct} />;
}
