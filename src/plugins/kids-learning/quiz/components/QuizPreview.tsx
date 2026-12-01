'use client';

import { useEffect, useState, type ReactElement } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/themes/neobrutal/ui/dialog';
import { loadQuizPreview } from '../previewAction';
import { QuestionPreviewBody } from './QuestionPreviewBody';

type Preview = NonNullable<Awaited<ReturnType<typeof loadQuizPreview>>>;

export function QuizPreview({ quizId, trigger }: { quizId: string; trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [quiz, setQuiz] = useState<Preview | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadQuizPreview(quizId).then((data) => {
      if (!cancelled) setQuiz(data);
    });
    return () => {
      cancelled = true;
    };
  }, [open, quizId]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{quiz?.title ?? 'Xem trước'}</DialogTitle>
        </DialogHeader>
        {quiz ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-foreground/70">
              {quiz.subjectName} · {quiz.gradeName} · {quiz.items.length} câu
            </p>
            <ol className="flex flex-col gap-4">
              {quiz.items.map((item, index) => (
                <li
                  key={item.questionId}
                  className="flex flex-col gap-2 border-b border-border/20 pb-3"
                >
                  <QuestionPreviewBody question={item} index={index} />
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <p className="text-sm text-foreground/60">Đang tải…</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
