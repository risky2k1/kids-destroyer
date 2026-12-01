export type AssignmentStatus = 'assigned' | 'submitted' | 'reviewed';

export const STATUS_LABELS: Record<AssignmentStatus, string> = {
  assigned: 'Chưa làm',
  submitted: 'Chờ chấm',
  reviewed: 'Đã xong',
};

const STATUS_TONES: Record<AssignmentStatus, 'warning' | 'info' | 'success'> = {
  assigned: 'warning',
  submitted: 'info',
  reviewed: 'success',
};

/** Maps assignment status to a semantic badge tone. */
export function statusTone(status: AssignmentStatus): 'warning' | 'info' | 'success' {
  return STATUS_TONES[status];
}

/** True only when an assignment is still unsubmitted and its due timestamp is in the past. */
export function isOverdue(dueAt: string | null, status: string, now: number): boolean {
  if (status !== 'assigned' || !dueAt) return false;
  const dueMs = new Date(dueAt).getTime();
  return Number.isFinite(dueMs) && dueMs < now;
}
