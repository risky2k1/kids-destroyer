'use client';

import { useEffect, useState, type ReactElement } from 'react';
import {
  parseDifficulty,
  pointsFor,
  type QuestionPreviewData,
} from '@/plugins/kids-learning/question-bank';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/themes/neobrutal/ui/dialog';
import { loadQuizPreview } from '../previewAction';
import { QuestionPreviewBody, type PreviewableQuestion } from './QuestionPreviewBody';

type PreviewItem = PreviewableQuestion & { id: string };
type PreviewLoadResult = { ok: true; items: QuestionPreviewData[] } | { ok: false; error: string };
type PreviewState =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'ready'; title?: string; items: PreviewItem[] };

type QuizPreviewProps = {
  trigger: ReactElement;
  title: string;
} & ({ quizId: string; load?: never } | { quizId?: never; load: () => Promise<PreviewLoadResult> });

/** Dialog previewing all questions of a saved or draft quiz in order. */
export function QuizPreview({ trigger, title, quizId, load }: QuizPreviewProps) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<PreviewState>({ status: 'loading' });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    if (quizId) {
      loadQuizPreview(quizId)
        .then((data) => {
          if (cancelled) return;
          if (!data) {
            setState({ status: 'error', error: 'Không tìm thấy đề' });
            return;
          }
          setState({
            status: 'ready',
            title: data.title,
            items: data.items.map((item) => ({
              id: item.questionId,
              type: item.type,
              prompt: item.prompt,
              difficulty: item.difficulty,
              imageUrl: item.imageUrl,
              content: item.content,
              answer: item.answer,
            })),
          });
        })
        .catch(() => {
          if (!cancelled) setState({ status: 'error', error: 'Không tải được xem trước, thử lại' });
        });
    } else if (load) {
      load()
        .then((res) => {
          if (cancelled) return;
          setState(
            res.ok
              ? { status: 'ready', items: res.items }
              : { status: 'error', error: res.error },
          );
        })
        .catch(() => {
          if (!cancelled) setState({ status: 'error', error: 'Không tải được xem trước, thử lại' });
        });
    }
    return () => {
      cancelled = true;
    };
  }, [open, quizId, load]);

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) setState({ status: 'loading' });
    setOpen(nextOpen);
  }

  const resolvedTitle = state.status === 'ready' && state.title ? state.title : title;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{resolvedTitle}</DialogTitle>
        </DialogHeader>
        {state.status === 'loading' ? (
          <p className="text-sm text-foreground/60">Đang tải…</p>
        ) : state.status === 'error' ? (
          <p className="text-sm text-red-600">{state.error}</p>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-foreground/70">{state.items.length} câu · thang điểm 10</p>
            <ol className="flex flex-col gap-4">
              {state.items.map((item, index) => (
                <li
                  key={`${item.id}-${index}`}
                  className="flex flex-col gap-2 border-b border-border/20 pb-3"
                >
                  <QuestionPreviewBody
                    question={item}
                    index={index}
                    points={pointsFor(parseDifficulty(item.difficulty))}
                  />
                </li>
              ))}
            </ol>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
