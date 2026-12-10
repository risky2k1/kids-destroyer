import map from './vn-map.json';
import { pointInRings, project, type Projection, type Ring } from './geo';

export const VN_MAP = map as unknown as {
  viewBox: string;
  projection: Projection;
  provinces: { code: string; name: string; rings: Ring[] }[];
  labels: { text: string; x: number; y: number }[];
};

export function provinceAt(lat: number, lng: number): string | null {
  const pt = project(VN_MAP.projection, lat, lng);
  return VN_MAP.provinces.find((p) => pointInRings(pt, p.rings))?.code ?? null;
}
