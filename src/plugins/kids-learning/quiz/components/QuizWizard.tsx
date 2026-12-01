'use client';

import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { PageHeader } from '@/core/ui/PageHeader';
import { useActionToast } from '@/core/ui/useActionToast';
import type { AssignableKid } from '@/plugins/kids-learning/assignment/client';
import { Button } from '@/themes/neobrutal/ui/button';
import { duplicateQuiz } from '../actions';
import { areaPaths, type Area } from '../lib/area';
import { appendUniqueItems, type WizardItem } from '../lib/wizard';
import { QuizStepAutoPick } from './QuizStepAutoPick';
import { QuizStepInfo } from './QuizStepInfo';
import { QuizStepManualPick } from './QuizStepManualPick';
import { QuizStepPickMode } from './QuizStepPickMode';
import { QuizStepReview } from './QuizStepReview';

type Option = { id: string; name: string };
type TopicOption = Option & { subjectId: string; gradeId: string };
type WizardQuiz = {
  id: string;
  title: string;
  subjectId: string;
  gradeId: string;
  locked: boolean;
  items: WizardItem[];
};
type WizardStep = 'info' | 'pick-mode' | 'auto-pick' | 'manual-pick' | 'review';

const hardShadow = 'shadow-[2px_2px_0_0_var(--color-border)]';

/** Three-step wizard orchestrating quiz metadata, auto/manual question picking, and review. */
export function QuizWizard({
  quiz,
  subjects,
  grades,
  topics,
  types,
  kids,
  area = 'admin',
  readOnly = false,
}: {
  quiz: WizardQuiz | null;
  subjects: Option[];
  grades: Option[];
  topics: TopicOption[];
  types: Option[];
  kids: AssignableKid[];
  area?: Area;
  readOnly?: boolean;
}) {
  const paths = areaPaths(area);
  const locked = quiz?.locked ?? false;
  const disabled = locked || readOnly;

  const [step, setStep] = useState<WizardStep>(quiz ? 'review' : 'info');
  const [title, setTitle] = useState(quiz?.title ?? '');
  const [subjectId, setSubjectId] = useState(quiz?.subjectId ?? subjects[0]?.id ?? '');
  const [gradeId, setGradeId] = useState(quiz?.gradeId ?? grades[0]?.id ?? '');
  const [items, setItems] = useState<WizardItem[]>(quiz?.items ?? []);

  const [, duplicateAction, duplicating] = useActionToast(duplicateQuiz);

  const header = (
    <PageHeader
      icon={ClipboardList}
      title={quiz ? 'Sửa đề' : 'Tạo đề'}
      crumbs={[{ href: paths.quizzes, label: 'Đề' }]}
      actions={
        disabled && quiz ? (
          <form action={duplicateAction}>
            <input type="hidden" name="id" value={quiz.id} />
            <input type="hidden" name="area" value={area} />
            <Button
              type="submit"
              size="sm"
              className={`h-7 border-2 ${hardShadow}`}
              disabled={duplicating}
            >
              Nhân bản để sửa
            </Button>
          </form>
        ) : undefined
      }
    />
  );

  if (!quiz && (subjects.length === 0 || grades.length === 0)) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {header}
        <p className="p-4 text-sm">Hãy tạo môn và lớp trước.</p>
      </div>
    );
  }

  const subjectName = subjects.find((item) => item.id === subjectId)?.name ?? '';
  const gradeName = grades.find((item) => item.id === gradeId)?.name ?? '';
  const existingQuestionIds = items.map((item) => item.questionId);
  const activeStage = disabled ? 3 : step === 'info' ? 1 : step === 'review' ? 3 : 2;
  const hasTitle = title.trim().length > 0;
  const dirty =
    !quiz ||
    title !== quiz.title ||
    subjectId !== quiz.subjectId ||
    gradeId !== quiz.gradeId ||
    items.length !== quiz.items.length ||
    items.some((item, index) => item.questionId !== quiz.items[index]?.questionId);

  const steps: { stage: 1 | 2 | 3; label: string; enabled: boolean; target: WizardStep }[] = [
    { stage: 1, label: '1. Thông tin', enabled: !disabled, target: 'info' },
    { stage: 2, label: '2. Lấy câu', enabled: !disabled && hasTitle, target: 'pick-mode' },
    {
      stage: 3,
      label: '3. Rà soát & Lưu',
      enabled: !disabled && hasTitle && (items.length > 0 || quiz !== null),
      target: 'review',
    },
  ];

  function handlePicked(picked: WizardItem[]) {
    setItems((current) => appendUniqueItems(current, picked));
    setStep('review');
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}
      <nav
        aria-label="Các bước tạo đề"
        className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/15 bg-background px-4 py-2.5"
      >
        {steps.map((item, idx) => {
          const isCurrent = activeStage === item.stage;
          return (
            <div key={item.stage} className="flex items-center gap-2">
              <button
                type="button"
                disabled={!item.enabled || isCurrent}
                onClick={() => setStep(item.target)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`rounded-base border-2 px-3 py-1 text-xs font-heading transition-colors ${
                  isCurrent
                    ? `border-border bg-main text-main-foreground ${hardShadow}`
                    : item.enabled
                      ? 'cursor-pointer border-border/40 bg-secondary-background text-foreground hover:border-border'
                      : 'cursor-default border-border/20 bg-secondary-background/60 text-foreground/50'
                }`}
              >
                {item.label}
              </button>
              {idx < steps.length - 1 ? (
                <span className="text-xs text-foreground/40">·</span>
              ) : null}
            </div>
          );
        })}
      </nav>

      {disabled || step === 'review' ? (
        <QuizStepReview
          quizId={quiz?.id}
          dirty={dirty}
          area={area}
          title={title}
          subjectId={subjectId}
          subjectName={subjectName}
          gradeId={gradeId}
          gradeName={gradeName}
          subjects={subjects}
          grades={grades}
          kids={kids}
          items={items}
          locked={locked}
          readOnly={readOnly}
          onItemsChange={setItems}
          onEditInfo={() => setStep('info')}
          onAddMore={() => setStep('pick-mode')}
        />
      ) : step === 'info' ? (
        <QuizStepInfo
          quizId={quiz?.id}
          area={area}
          title={title}
          subjectId={subjectId}
          gradeId={gradeId}
          subjects={subjects}
          grades={grades}
          hasItems={items.length > 0}
          disabled={disabled}
          onTitleChange={setTitle}
          onScopeChange={(nextSubjectId, nextGradeId) => {
            setSubjectId(nextSubjectId);
            setGradeId(nextGradeId);
            setItems([]);
          }}
          onContinue={() => setStep(items.length > 0 ? 'review' : 'pick-mode')}
        />
      ) : step === 'pick-mode' ? (
        <QuizStepPickMode
          subjectName={subjectName}
          gradeName={gradeName}
          itemCount={items.length}
          onSelectAuto={() => setStep('auto-pick')}
          onSelectManual={() => setStep('manual-pick')}
          onBack={() => setStep(items.length > 0 ? 'review' : 'info')}
        />
      ) : step === 'auto-pick' ? (
        <QuizStepAutoPick
          area={area}
          subjectId={subjectId}
          subjectName={subjectName}
          gradeId={gradeId}
          gradeName={gradeName}
          topics={topics}
          types={types}
          existingQuestionIds={existingQuestionIds}
          onPicked={handlePicked}
          onBack={() => setStep('pick-mode')}
        />
      ) : (
        <QuizStepManualPick
          area={area}
          subjectId={subjectId}
          subjectName={subjectName}
          gradeId={gradeId}
          gradeName={gradeName}
          topics={topics}
          types={types}
          existingQuestionIds={existingQuestionIds}
          onPicked={handlePicked}
          onBack={() => setStep('pick-mode')}
        />
      )}
    </div>
  );
}
