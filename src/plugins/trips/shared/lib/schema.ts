import { z } from 'zod';

import { asPlain } from '@/core/text/plain';

/** Blank (or whitespace-only) form values become null before validation. */
const blankToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(blankToNull, schema.nullable());
const optionalText = (max: number, message: string) =>
  optional(z.preprocess(asPlain, z.string().trim().max(max, message)));

const mapsUrl = optional(
  z
    .string()
    .trim()
    .regex(/^https:\/\/\S+$/, 'Link phải bắt đầu bằng https://')
    .max(2000),
);

const stopsSchema = z.preprocess(
  (raw) => {
    // No field at all = the stops editor never loaded; saving would wipe the trip's stops.
    if (raw === undefined || raw === null || raw === '') return 'missing';
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw);
      } catch {
        return 'invalid-json';
      }
    }
    return raw;
  },
  z
    .array(
      z.object({
        spotId: z.uuid('Điểm không hợp lệ'),
        activity: optionalText(200, 'Hoạt động tối đa 200 ký tự'),
      }),
      {
        error: (iss) =>
          iss.input === 'missing'
            ? 'Danh sách điểm chưa tải xong, hãy thử lại'
            : 'Danh sách điểm không hợp lệ',
      },
    )
    .max(50, 'Tối đa 50 điểm'),
);

export const tripInput = z.object({
  title: z.preprocess(
    asPlain,
    z.string().trim().min(1, 'Nhập tên chuyến đi').max(100, 'Tên tối đa 100 ký tự'),
  ),
  status: z.enum(['planned', 'done'], 'Trạng thái không hợp lệ'),
  days: z.coerce
    .number()
    .int('Số ngày không hợp lệ')
    .min(1, 'Ít nhất 1 ngày')
    .max(30, 'Tối đa 30 ngày'),
  companions: optionalText(200, 'Đi cùng tối đa 200 ký tự'),
  note: optionalText(2000, 'Ghi chú tối đa 2000 ký tự'),
  startDate: optional(
    z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày không hợp lệ'),
  ),
  stops: stopsSchema,
});

/** Raw object for tripInput from the trip form (`stops` is a JSON string field). */
export function tripFormValues(fd: FormData): unknown {
  const one = (key: string) => fd.get(key) ?? '';
  return {
    title: one('title'),
    status: one('status'),
    days: one('days'),
    companions: one('companions'),
    note: one('note'),
    startDate: one('startDate'),
    stops: one('stops'),
  };
}

const COORD_MSG = 'Thiếu toạ độ, hãy dán link Google Maps hoặc bấm lên bản đồ';
/** Blank or non-numeric → message (Number('') would silently be 0). */
const coord = (limit: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? (v.trim() === '' ? NaN : Number(v)) : v),
    z.number(COORD_MSG).min(-limit, COORD_MSG).max(limit, COORD_MSG),
  );

export const spotInput = z.object({
  name: z.preprocess(
    asPlain,
    z.string().trim().min(1, 'Nhập tên điểm').max(100, 'Tên tối đa 100 ký tự'),
  ),
  lat: coord(90),
  lng: coord(180),
  provinceCode: z.string().trim().min(1, 'Chọn tỉnh cho điểm này'),
  mapsUrl,
  note: optionalText(1000, 'Ghi chú tối đa 1000 ký tự'),
});

/** Raw object for spotInput from the spot form. */
export function spotFormValues(fd: FormData): unknown {
  const one = (key: string) => fd.get(key) ?? '';
  return {
    name: one('name'),
    lat: one('lat'),
    lng: one('lng'),
    provinceCode: one('provinceCode'),
    mapsUrl: one('mapsUrl'),
    note: one('note'),
  };
}

export const highlightsInput = z.object({
  code: z.string().trim().min(1, 'Thiếu mã tỉnh'),
  highlights: optionalText(1000, 'Tối đa 1000 ký tự'),
});
