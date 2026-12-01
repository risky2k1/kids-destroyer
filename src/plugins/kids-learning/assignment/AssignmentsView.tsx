import { Send } from 'lucide-react';
import { PageHeader } from '@/core/ui/PageHeader';
import { listCatalog } from '@/plugins/kids-learning/catalog';
import { Button } from '@/themes/neobrutal/ui/button';
import { AssignDialog } from './components/AssignDialog';
import { AssignmentsTable } from './components/AssignmentsTable';
import { listAssignableKids, listAssignments } from './queries';

export async function AssignmentsView({ basePath }: { basePath: 'admin' | 'parent' }) {
  const [assignments, kids, catalog] = await Promise.all([
    listAssignments(),
    listAssignableKids(),
    listCatalog(),
  ]);

  const assignDialog = (
    <AssignDialog
      kids={kids}
      subjects={catalog.subjects}
      grades={catalog.grades}
      trigger={
        <Button
          type="button"
          size="sm"
          className="h-8 px-2.5 text-xs shadow-[2px_2px_0_0_var(--color-border)] sm:h-9 sm:px-3 sm:text-sm"
        >
          + Giao bài
        </Button>
      }
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 sm:gap-6">
      {basePath === 'admin' ? <PageHeader icon={Send} title="Giao bài" /> : null}
      <div className="flex min-h-64 flex-1 flex-col gap-3">
        <div className="flex shrink-0 items-center justify-between">
          <h2 className="text-xl font-heading">Bài đã giao</h2>
          {assignDialog}
        </div>
        <AssignmentsTable rows={assignments} basePath={basePath} />
      </div>
    </div>
  );
}
