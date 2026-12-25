import { expect, it } from 'vitest';
import { storyErrorMessage } from './errors';

it('explains database errors in Vietnamese', () => {
  expect(storyErrorMessage({ code: '23505' })).toBe('Màu này vừa có người chọn');
  expect(storyErrorMessage({ code: '42501' })).toBe('Bạn không có quyền làm việc này');
  expect(storyErrorMessage({ code: 'XX000' })).toBe('Không lưu được, thử lại nhé');
  expect(storyErrorMessage(null)).toBe('Không lưu được, thử lại nhé');
});
