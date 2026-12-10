// Pure map geometry, shared by the build script (scripts/build-vn-map.mjs), the server and the client.
// Keep this file import-free so Node can load it directly.

/** One closed polygon ring in projected (SVG) coordinates. */
export type Ring = [number, number][];

/** Mercator fitted to the map: x = (λ − x0)·k, y = (y0 − ln tan(π/4 + φ/2))·k. */
export interface Projection {
  k: number;
  x0: number;
  y0: number;
}

const RAD = Math.PI / 180;

export function project(p: Projection, lat: number, lng: number): [number, number] {
  const x = (lng * RAD - p.x0) * p.k;
  const y = (p.y0 - Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2))) * p.k;
  return [x, y];
}

export function unproject(p: Projection, x: number, y: number): [number, number] {
  const lat = (2 * Math.atan(Math.exp(p.y0 - y / p.k)) - Math.PI / 2) / RAD;
  return [lat, (x / p.k + p.x0) / RAD];
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export function ringsToPath(rings: Ring[]): string {
  return rings
    .map((ring) => 'M' + ring.map(([x, y]) => `${r1(x)},${r1(y)}`).join('L') + 'Z')
    .join('');
}

/** Even-odd test over every ring, so holes and multi-part shapes both work. */
export function pointInRings([px, py]: [number, number], rings: Ring[]): boolean {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/** SVG viewBox "x y w h" around the points, padded, at least minSpan wide and high, centred. */
export function fitViewBox(points: [number, number][], pad: number, minSpan: number): string {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const w = Math.max(maxX - minX + 2 * pad, minSpan);
  const h = Math.max(maxY - minY + 2 * pad, minSpan);
  const x = (minX + maxX) / 2 - w / 2;
  const y = (minY + maxY) / 2 - h / 2;
  return [x, y, w, h].map(r1).join(' ');
}
