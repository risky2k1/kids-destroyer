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

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function jsonList(raw: unknown) {
  // No field at all = the editor never loaded; saving would wipe the saved list.
  if (raw === undefined || raw === null || raw === '') return 'missing';
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return 'invalid-json';
    }
  }
  return raw;
}

const stopsSchema = z.preprocess(
  jsonList,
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

const momentsSchema = z.preprocess(
  jsonList,
  z
    .array(
      z.object({
        at: z.string().regex(CLOCK_RE, 'Giờ không hợp lệ'),
        label: z.preprocess(
          asPlain,
          z.string().trim().min(1, 'Nhập việc làm').max(200, 'Việc làm tối đa 200 ký tự'),
        ),
        placeId: optional(z.uuid('Quán không hợp lệ')),
      }),
      {
        error: (iss) =>
          iss.input === 'missing'
            ? 'Danh sách mốc chưa tải xong, hãy thử lại'
            : 'Danh sách mốc không hợp lệ',
      },
    )
    .max(50, 'Tối đa 50 mốc'),
);

const title = z.preprocess(
  asPlain,
  z.string().trim().min(1, 'Nhập tên chuyến đi').max(100, 'Tên tối đa 100 ký tự'),
);
const status = z.enum(['planned', 'done'], 'Trạng thái không hợp lệ');
const note = optionalText(2000, 'Ghi chú tối đa 2000 ký tự');
const optionalDate = optional(z.string().trim().regex(DATE_RE, 'Ngày không hợp lệ'));
/** Blank fails before the date regex so the form asks for a day, not a format. */
const requiredDate = z.string().trim().min(1, 'Nhập ngày').regex(DATE_RE, 'Ngày không hợp lệ');

const tripBranch = z.object({
  kind: z.literal('trip'),
  title,
  status,
  days: z.coerce
    .number()
    .int('Số ngày không hợp lệ')
    .min(1, 'Ít nhất 1 ngày')
    .max(30, 'Tối đa 30 ngày'),
  companions: optionalText(200, 'Đi cùng tối đa 200 ký tự'),
  note,
  startDate: optionalDate,
  stops: stopsSchema,
});

const outingBranch = z.object({
  kind: z.literal('outing'),
  title,
  status,
  note,
  startDate: requiredDate,
  moments: momentsSchema,
});

export const tripInput = z.discriminatedUnion('kind', [tripBranch, outingBranch]);

export const outingPlaceName = z.preprocess(
  asPlain,
  z.string().trim().min(1, 'Nhập tên quán').max(100, 'Tên tối đa 100 ký tự'),
);

/** Raw object for tripInput. `stops` and `moments` are JSON string fields, one per kind. */
export function tripFormValues(fd: FormData): unknown {
  const one = (key: string) => fd.get(key) ?? '';
  const rawKind = fd.get('kind');
  const kind = rawKind == null || rawKind === '' ? 'trip' : rawKind;
  const shared = {
    kind,
    title: one('title'),
    status: one('status'),
    note: one('note'),
    startDate: one('startDate'),
  };
  if (kind === 'outing') return { ...shared, moments: fd.get('moments') ?? undefined };
  return {
    ...shared,
    days: one('days'),
    companions: one('companions'),
    stops: fd.get('stops') ?? undefined,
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
