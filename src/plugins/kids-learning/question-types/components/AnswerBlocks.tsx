'use client';

import type { ReactNode } from 'react';
import type { ReviewTone } from '../lib/reviewTone';

const KID_BLOCK_STYLE: Record<
  Exclude<ReviewTone, 'preview'>,
  { container: string; status: string | null }
> = {
  success: {
    container:
      'border-green-600 bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300',
    status: '✓ Đúng',
  },
  danger: {
    container: 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    status: '✗ Sai',
  },
  partial: {
    container: 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    status: 'Đúng một phần',
  },
  unanswered: {
    container: 'border-border bg-secondary-background text-foreground',
    status: null,
  },
};

/**
 * Renders the kid's answer block and the correct answer block for question review.
 */
export function AnswerBlocks({
  tone,
  kid,
  correct,
}: {
  tone: ReviewTone;
  kid: ReactNode;
  correct: ReactNode;
}) {
  const kidStyle = tone === 'preview' ? null : KID_BLOCK_STYLE[tone];

  return (
    <div className="flex flex-col gap-2 text-sm">
      {kidStyle ? (
        <div className={`rounded-base border-2 p-3 ${kidStyle.container}`}>
          <div className="mb-1 flex items-center justify-between gap-2 text-xs font-bold">
            <span>Bé trả lời</span>
            {kidStyle.status ? <span>{kidStyle.status}</span> : null}
          </div>
          <div>
            {tone === 'unanswered' ? (
              <p className="italic text-foreground/70">Bé chưa trả lời</p>
            ) : (
              kid
            )}
          </div>
        </div>
      ) : null}

      {tone !== 'success' ? (
        <div className="rounded-base border-2 border-border bg-secondary-background p-3 text-foreground">
          <div className="mb-1 text-xs font-bold">Đáp án đúng</div>
          <div>{correct}</div>
        </div>
      ) : null}
    </div>
  );
}
