import { expect, it } from 'vitest';
import { VN_MAP, provinceAt } from './vnMap';

it('finds the province of a point', () => {
  const hn = VN_MAP.provinces.find((p) => p.name === 'Hà Nội')!.code;
  expect(provinceAt(21.0285, 105.8542)).toBe(hn);
  expect(provinceAt(0, 0)).toBeNull();
});
