import { z } from 'zod';
import { asPlain } from '@/core/text/plain';
import { DOODLE_KEYS } from './types';

/** Forms send line breaks as CRLF; the field counted each as one character. */
const typed = (v: unknown) => {
  const plain = asPlain(v);
  return typeof plain === 'string' ? plain.replace(/\r\n?/g, '\n') : plain;
};
const text = (max: number, empty: string, long: string) =>
  z.preprocess(typed, z.string(empty).trim().min(1, empty).max(max, long));
const blankToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);

export const noteInput = text(200, 'Viết gì đó đã nhé', 'Lời nhắn tối đa 200 ký tự');

export const leadInput = z.preprocess(
  blankToNull,
  text(120, 'Lời dẫn không hợp lệ', 'Lời dẫn tối đa 120 ký tự').nullable(),
);

export const personName = text(30, 'Nhập tên của bạn', 'Tên tối đa 30 ký tự');

export const personInput = z.object({
  name: personName,
  ink: z.enum(['blue', 'pink'], 'Chọn màu mực'),
});

export const startInput = (today: string) =>
  z.iso
    .date('Ngày bắt đầu không hợp lệ')
    .refine((d) => d <= today, 'Ngày bắt đầu không được sau hôm nay');

export const doodleInput = z.preprocess(
  blankToNull,
  z.enum(DOODLE_KEYS, 'Hình vẽ không hợp lệ').nullable(),
);
