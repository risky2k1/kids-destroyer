const MESSAGES: Record<string, string> = {
  '23503': 'Điểm này đang có trong chuyến đi',
  '23505': 'Tên này đã có rồi',
  '23514': 'Dữ liệu không hợp lệ',
  '42501': 'Bạn không có quyền làm việc này',
};

/** Postgres error → Vietnamese message for the UI. */
export function dbErrorMessage(error: { code?: string } | null): string {
  return (error?.code && MESSAGES[error.code]) || 'Không lưu được, thử lại nhé';
}

/** Save-trip errors. A locked kind is named; a missing spot still uses `fk` or the shared 23503 text. */
export function saveTripError(
  error: { code?: string; message?: string } | null,
  fk?: string,
): string {
  if (error?.message === 'kind is fixed') return 'Không đổi được loại chuyến';
  return (error?.code === '23503' && fk) || dbErrorMessage(error);
}
