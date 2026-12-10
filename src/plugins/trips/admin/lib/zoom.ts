import { fitViewBox, pointInRings, project } from '@/plugins/trips/shared';
import { VN_MAP } from '@/plugins/trips/shared/map';

/**
 * viewBox around the province part (ring) under the point, or null on the sea. Only that ring:
 * Khánh Hòa and Đà Nẵng also own far-off archipelagos, which would make the box country-sized.
 */
export function provinceViewBox(lat: number, lng: number): string | null {
  const pt = project(VN_MAP.projection, lat, lng);
  for (const p of VN_MAP.provinces) {
    const ring = p.rings.find((r) => pointInRings(pt, [r]));
    if (ring) return fitViewBox(ring, 15, 60);
  }
  return null;
}
