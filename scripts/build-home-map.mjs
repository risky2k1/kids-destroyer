// Builds public/vietnam.svg (home page cover) from the trips map: same provinces and islands, fewer points.
import { readFileSync, writeFileSync } from 'node:fs';

const MIN_STEP = 4;
const map = JSON.parse(readFileSync('src/plugins/trips/shared/lib/vn-map.json', 'utf8'));

function simplify(ring) {
  const kept = [];
  for (const [x, y] of ring) {
    const last = kept.at(-1);
    if (!last || Math.hypot(x - last[0], y - last[1]) >= MIN_STEP)
      kept.push([Math.round(x), Math.round(y)]);
  }
  if (kept.length >= 3) return kept;
  // Tiny islands would collapse to nothing; keep them as a visible speck.
  const [x, y] = ring[0].map(Math.round);
  return [
    [x, y],
    [x + 3, y],
    [x + 1, y + 3],
  ];
}

const paths = map.provinces
  .map(
    (p) =>
      `<path d="${p.rings
        .map(
          (r) =>
            `M${simplify(r)
              .map((pt) => pt.join(' '))
              .join('L')}Z`,
        )
        .join('')}"/>`,
  )
  .join('');
writeFileSync(
  'public/vietnam.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${map.viewBox}" fill="#fff" stroke="#0a5f43" stroke-width="3">${paths}</svg>\n`,
);
