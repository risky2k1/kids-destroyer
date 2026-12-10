import { describe, expect, it } from 'vitest';
import { VN_MAP, provinceAt } from '@/plugins/trips/shared/map';
import { provinceViewBox } from './zoom';

const width = (vb: string) => Number(vb.split(' ')[2]);
const countryWidth = width(VN_MAP.viewBox);

describe('provinceViewBox', () => {
  it('zooms to the province under the point', () => {
    const vb = provinceViewBox(21.03, 105.85); // Hà Nội
    expect(vb).not.toBeNull();
    expect(width(vb!)).toBeLessThan(countryWidth / 5);
    expect(width(vb!)).toBeGreaterThanOrEqual(60);
  });
  it('zooms to the mainland part only, not far-off islands of the same province', () => {
    const vb = provinceViewBox(12.24, 109.19); // Nha Trang, Khánh Hòa (which also holds Trường Sa)
    expect(provinceAt(12.24, 109.19)).not.toBeNull();
    expect(width(vb!)).toBeLessThan(countryWidth / 5);
  });
  it('is null on the sea', () => {
    expect(provinceAt(17, 108.5)).toBeNull();
    expect(provinceViewBox(17, 108.5)).toBeNull();
  });
});
