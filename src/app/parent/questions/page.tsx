import { Suspense } from 'react';
import Link from 'next/link';
import { CircleHelp } from 'lucide-react';
import { PATHS } from '@/core/routes';
import { PageHeader } from '@/core/ui/PageHeader';
import { TableSkeleton } from '@/core/ui/PageSkeletons';
import { parseQuestionFilter } from '@/plugins/kids-learning/question-bank';
import { QuestionsView } from '@/plugins/kids-learning/question-bank/server';
import { buttonVariants } from '@/themes/neobrutal/ui/button';

const hardShadow = 'shadow-[2px_2px_0_0_var(--color-border)]';

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filter = parseQuestionFilter({
    q: first(params.q),
    subject: first(params.subject),
    grade: first(params.grade),
    topic: first(params.topic),
    type: first(params.type),
    difficulty: first(params.difficulty),
    origin: first(params.origin),
    page: first(params.page),
  });

  return (
    <Suspense
      fallback={
        <>
          <PageHeader
            icon={CircleHelp}
            title="Câu hỏi"
            actions={
              <Link
                href={PATHS.parent.newQuestion}
                className={buttonVariants({ size: 'sm', className: `h-7 border-2 ${hardShadow}` })}
              >
                + Tạo
              </Link>
            }
          />
          <TableSkeleton columns={8} rows={8} withHeader={false} />
        </>
      }
    >
      <QuestionsView area="parent" filter={filter} />
    </Suspense>
  );
}
