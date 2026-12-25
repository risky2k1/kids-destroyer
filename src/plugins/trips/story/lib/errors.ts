import { dbErrorMessage } from '@/plugins/trips/shared';

const MESSAGES: Record<string, string> = {
  '23503': 'Mốc này không còn nữa, hãy tải lại trang',
  '23505': 'Màu này vừa có người chọn',
};

export const storyErrorMessage = (error: { code?: string } | null): string =>
  (error?.code && MESSAGES[error.code]) || dbErrorMessage(error);
