import { expect, it } from 'vitest';
import { dbErrorMessage, saveTripError } from './errors';

it('maps db codes', () => {
  expect(dbErrorMessage({ code: '23503' })).toBe('Điểm này đang có trong chuyến đi');
  expect(dbErrorMessage({ code: '99999' })).toBe('Không lưu được, thử lại nhé');
  expect(dbErrorMessage(null)).toBe('Không lưu được, thử lại nhé');
});

it('maps a fixed kind and keeps the spot foreign-key message', () => {
  const fk = 'Có điểm không còn tồn tại, hãy tải lại trang';
  expect(saveTripError({ code: 'P0001', message: 'kind is fixed' })).toBe(
    'Không đổi được loại chuyến',
  );
  expect(saveTripError({ code: '23503' }, fk)).toBe(fk);
  expect(saveTripError({ code: '23503' })).toBe('Điểm này đang có trong chuyến đi');
});
