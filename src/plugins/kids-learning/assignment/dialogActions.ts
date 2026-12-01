'use server';

import type { z } from 'zod';
import { requireUser } from '@/core/auth/session';
import { createClient } from '@/core/supabase/server';
import { assignmentErrorMessage } from './lib/errors';
import { quizSearchInput, type AssignableQuiz } from './lib/quizSearch';
import { searchAssignableQuizzes } from './queries';

export async function searchAssignableQuizzesAction(
  input: z.input<typeof quizSearchInput>,
): Promise<
  | { ok: true; rows: AssignableQuiz[]; total: number; page: number; totalPages: number }
  | { ok: false; error: string }
> {
  await requireUser();
  const parsed = quizSearchInput.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ' };
  }

  const sb = await createClient();
  try {
    const result = await searchAssignableQuizzes(sb, parsed.data);
    return { ok: true, ...result };
  } catch (error) {
    const err = error && typeof error === 'object' ? (error as { code?: string }) : {};
    return { ok: false, error: assignmentErrorMessage(err) };
  }
}
