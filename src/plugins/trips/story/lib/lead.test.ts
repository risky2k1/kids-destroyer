import { expect, it } from 'vitest';
import { autoLead } from './lead';

it.each([
  [0, null],
  [1, '1 ngày sau.'],
  [13, '13 ngày sau.'],
  [14, '2 tuần sau.'],
  [59, '8 tuần sau.'],
  [60, '2 tháng sau.'],
  [199, '6 tháng sau.'],
  [200, '200 ngày không ghi gì. Chắc tại mải vui.'],
])('autoLead(%i)', (days, text) => expect(autoLead(days)).toBe(text));
