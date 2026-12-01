import Link from 'next/link';
import { CircleHelp } from 'lucide-react';
import { listCatalog } from '@/plugins/kids-learning/catalog';
import { PATHS } from '@/core/routes';
import { PageHeader } from '@/core/ui/PageHeader';
import { getPlugin, PLUGIN_IDS } from '@/plugins/kids-learning/question-types';
import { buttonVariants } from '@/themes/neobrutal/ui/button';
import { QuestionFilters } from './components/QuestionFilters';
import { QuestionsTable } from './components/QuestionsTable';
import type { QuestionPageFilter } from './lib/filters';
import { listQuestionsPage } from './queries';

const hardShadow = 'shadow-[2px_2px_0_0_var(--color-border)]';

export async function QuestionsView({
  filter,
  area = 'admin',
}: {
  filter: QuestionPageFilter;
  area?: 'admin' | 'parent';
}) {
  const root = area === 'parent' ? PATHS.parent : PATHS.admin;
  const [pageResult, catalog] = await Promise.all([
    listQuestionsPage({
      ...filter,
      scope: area === 'parent' ? 'systemOrMine' : 'all',
    }),
    listCatalog(),
  ]);
  const types = PLUGIN_IDS.flatMap((id) => {
    const plugin = getPlugin(id);
    return plugin ? [{ id, name: plugin.name }] : [];
  });
  const topics = catalog.topics.map((topic) => ({
    id: topic.id,
    name: topic.name,
    subjectId: topic.subject_id,
    gradeId: topic.grade_id,
  }));
  const activeFilter: QuestionPageFilter = {
    ...filter,
    page: pageResult.page,
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        icon={CircleHelp}
        title="Câu hỏi"
        actions={
          <Link
            href={root.newQuestion}
            className={buttonVariants({ size: 'sm', className: `h-7 border-2 ${hardShadow}` })}
          >
            + Tạo
          </Link>
        }
      />
      <QuestionsTable
        rows={pageResult.rows}
        total={pageResult.total}
        page={pageResult.page}
        totalPages={pageResult.totalPages}
        filter={activeFilter}
        topics={topics}
        subjects={catalog.subjects}
        grades={catalog.grades}
        area={area}
        header={
          <>
            <QuestionFilters
              subjects={catalog.subjects}
              grades={catalog.grades}
              topics={topics}
              types={types}
              q={filter.q}
              subject={filter.subjectId}
              grade={filter.gradeId}
              topic={filter.topicId}
              type={filter.type}
              difficulty={filter.difficulty}
              origin={filter.origin}
              area={area}
              listPath={root.questions}
            />
            <span className="text-foreground/60">· {pageResult.total}</span>
          </>
        }
      />
    </div>
  );
}
