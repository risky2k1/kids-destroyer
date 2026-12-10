import { expect, it } from 'vitest';
import { dbErrorMessage } from './errors';

it('maps db codes', () => {
  expect(dbErrorMessage({ code: '23503' })).toBe('Điểm này đang có trong chuyến đi');
  expect(dbErrorMessage({ code: '99999' })).toBe('Không lưu được, thử lại nhé');
  expect(dbErrorMessage(null)).toBe('Không lưu được, thử lại nhé');
});
