'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/themes/neobrutal/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/themes/neobrutal/ui/card';
import { Input } from '@/themes/neobrutal/ui/input';
import { Label } from '@/themes/neobrutal/ui/label';
import { NativeSelect } from '@/themes/neobrutal/ui/native-select';
import type { Area } from '../lib/area';
import { ArchiveQuizButton } from './ArchiveQuizButton';

type Option = { id: string; name: string };

/** Step 1: Collects quiz title, subject, and grade before picking questions. */
export function QuizStepInfo({
  quizId,
  area,
  title,
  subjectId,
  gradeId,
  subjects,
  grades,
  hasItems,
  disabled,
  onTitleChange,
  onScopeChange,
  onContinue,
}: {
  quizId?: string;
  area: Area;
  title: string;
  subjectId: string;
  gradeId: string;
  subjects: Option[];
  grades: Option[];
  hasItems: boolean;
  disabled: boolean;
  onTitleChange: (title: string) => void;
  onScopeChange: (subjectId: string, gradeId: string) => void;
  onContinue: () => void;
}) {
  const [titleError, setTitleError] = useState('');

  function handleScopeSelect(next: { subjectId?: string; gradeId?: string }) {
    const nextSubject = next.subjectId ?? subjectId;
    const nextGrade = next.gradeId ?? gradeId;
    if (nextSubject === subjectId && nextGrade === gradeId) return;
    if (hasItems && !window.confirm('Đổi môn hoặc lớp sẽ bỏ các câu đang chọn. Tiếp tục?')) {
      return;
    }
    onScopeChange(nextSubject, nextGrade);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError('Nhập tên đề');
      return;
    }
    setTitleError('');
    onContinue();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4">
          <Card size="sm" className="bg-secondary-background">
            <CardHeader>
              <CardTitle className="text-base">Thông tin đề</CardTitle>
              <CardDescription>
                Đặt tên, chọn môn học và khối lớp trước khi lấy câu hỏi từ ngân hàng.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                id="quiz-step-info-form"
                onSubmit={handleSubmit}
                className="flex flex-col gap-4"
              >
                <fieldset disabled={disabled} className="m-0 flex flex-col gap-4 border-0 p-0">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="quiz-wizard-title">Tên đề</Label>
                    <Input
                      id="quiz-wizard-title"
                      value={title}
                      maxLength={100}
                      required
                      placeholder="Ví dụ: Kiểm tra Toán giữa kỳ 1"
                      onChange={(event) => {
                        onTitleChange(event.target.value);
                        if (titleError) setTitleError('');
                      }}
                    />
                    {titleError ? <p className="text-xs text-red-600">{titleError}</p> : null}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="quiz-wizard-subject">Môn</Label>
                      <NativeSelect
                        id="quiz-wizard-subject"
                        value={subjectId}
                        onChange={(event) => handleScopeSelect({ subjectId: event.target.value })}
                      >
                        {subjects.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="quiz-wizard-grade">Lớp</Label>
                      <NativeSelect
                        id="quiz-wizard-grade"
                        value={gradeId}
                        onChange={(event) => handleScopeSelect({ gradeId: event.target.value })}
                      >
                        {grades.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>

                  {hasItems ? (
                    <p className="text-xs text-foreground/70">
                      Đề đang có câu hỏi. Nếu đổi môn hoặc lớp, danh sách câu đang chọn sẽ được xóa.
                    </p>
                  ) : null}
                </fieldset>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="shrink-0 border-t border-border/15 bg-background px-4 py-3">
        <div className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-2">
          <div>{quizId && !disabled ? <ArchiveQuizButton id={quizId} area={area} /> : null}</div>
          <Button type="submit" form="quiz-step-info-form" disabled={disabled}>
            Tiếp tục →
          </Button>
        </div>
      </div>
    </div>
  );
}
