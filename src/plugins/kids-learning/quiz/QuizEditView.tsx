import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/core/auth/session';
import { listAssignableKids } from '@/plugins/kids-learning/assignment/server';
import { listCatalog } from '@/plugins/kids-learning/catalog';
import { listEnabledTypes } from '@/plugins/kids-learning/question-bank/server';
import { QuizWizard } from './components/QuizWizard';
import { type Area } from './lib/area';
import { getQuiz } from './queries';

export async function QuizEditView({ id, area = 'admin' }: { id?: string; area?: Area }) {
  const [catalog, types, quiz, user, kids] = await Promise.all([
    listCatalog(),
    listEnabledTypes(),
    id ? getQuiz(id) : Promise.resolve(null),
    getCurrentUser(),
    listAssignableKids(),
  ]);
  if (id && !quiz) notFound();
  const readOnly = area === 'parent' && !!quiz && quiz.createdBy !== user?.id;
  const topics = catalog.topics.map((topic) => ({
    id: topic.id,
    name: topic.name,
    subjectId: topic.subject_id,
    gradeId: topic.grade_id,
  }));

  return (
    <QuizWizard
      area={area}
      readOnly={readOnly}
      quiz={quiz}
      subjects={catalog.subjects}
      grades={catalog.grades}
      topics={topics}
      types={types.map(({ id: typeId, name }) => ({ id: typeId, name }))}
      kids={kids}
    />
  );
}
