import { Suspense } from 'react';
import Link from 'next/link';
import { canEnter } from '@/core/acl/access';
import { getCurrentUser } from '@/core/auth/session';
import { PATHS } from '@/core/routes';
import { AssignmentsPageSkeleton } from '@/core/ui/PageSkeletons';
import { AssignmentsView } from '@/plugins/kids-learning/assignment';
import { Button } from '@/themes/neobrutal/ui/button';

export default async function ParentHome() {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 sm:gap-6">
      <h1 className="shrink-0 text-xl sm:text-2xl">Xin chào {user?.displayName}</h1>
      {user && canEnter('kid', user) && (
        <Button
          render={<Link href={PATHS.parent.kidMode} />}
          nativeButton={false}
          size="sm"
          className="self-start sm:h-11 sm:px-8 sm:text-base"
        >
          Cho bé làm bài
        </Button>
      )}
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button
          render={<Link href={PATHS.parent.quizzes} />}
          nativeButton={false}
          size="sm"
          variant="neutral"
          className="self-start sm:h-11 sm:px-8 sm:text-base"
        >
          Kho đề
        </Button>
        {process.env.GEMINI_API_KEY ? (
          <Button
            render={<Link href={PATHS.parent.aiQuiz} />}
            nativeButton={false}
            size="sm"
            variant="neutral"
            className="self-start sm:h-11 sm:px-8 sm:text-base"
          >
            Tạo đề bằng AI
          </Button>
        ) : null}
      </div>
      <Suspense fallback={<AssignmentsPageSkeleton />}>
        <AssignmentsView basePath="parent" />
      </Suspense>
    </div>
  );
}
