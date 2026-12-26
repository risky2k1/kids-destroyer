export type Pt = [number, number];

export type Block = {
  /** Measured height of the text. */
  height: number;
  /** Drawing in a 0–100 box, see doodles.ts. */
  points: Pt[];
  /** Days until the next entry (or today). */
  gapDays: number;
  /** Measured height of the lead that sits in the gap above this entry; 0 without one. */
  leadHeight: number;
  /** Do not mirror the drawing on the right side (maps). */
  upright?: boolean;
  /** y in the drawing box where steam rises. */
  steam?: number;
};

export type StoryPath = {
  ink: Pt[];
  dashed: Pt[];
  /** Top of every text block: past entries, today, upcoming entries. */
  tops: number[];
  /** Per past entry: index in `ink` where its drawing starts. */
  anchors: number[];
  steam: { entry: number; paths: string[] }[];
  height: number;
};

/** Below every lead, above the entry it introduces. */
export const LEAD_SPACE = 30;
/** Above a lead, for the line to loop without touching text. */
const LOOP_ROOM = 120;

/** Drawings and text share the width; even entries draw on the left, odd ones on the right. */
export function columnOf(width: number): { drawing: number; text: number } {
  const drawing = Math.min(width * 0.42, 230);
  return { drawing, text: width - drawing - 22 };
}

const n = (v: number) => String(Math.round(v * 10) / 10);

/** Catmull-Rom control points between two neighbours; null for a repeated point. */
function controls(points: Pt[], i: number): [Pt, Pt, Pt, Pt] | null {
  const b = points[i];
  const c = points[i + 1];
  if (b[0] === c[0] && b[1] === c[1]) return null;
  const a = points[i - 1] ?? b;
  const e = points[i + 2] ?? c;
  // A long neighbour must not throw a short segment past its end.
  const limit = Math.hypot(c[0] - b[0], c[1] - b[1]) / 2;
  const handle = (from: Pt, to: Pt): Pt => {
    const [dx, dy] = [(to[0] - from[0]) / 6, (to[1] - from[1]) / 6];
    const k = Math.min(1, limit / (Math.hypot(dx, dy) || 1));
    return [dx * k, dy * k];
  };
  const out = handle(a, c);
  const into = handle(b, e);
  return [b, [b[0] + out[0], b[1] + out[1]], [c[0] - into[0], c[1] - into[1]], c];
}

/** Smooth SVG path through the points. */
export function curve(points: Pt[]): string {
  if (points.length === 0) return '';
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const bezier = controls(points, i);
    if (!bezier) continue;
    d +=
      'C' +
      bezier
        .slice(1)
        .map(([x, y]) => `${n(x)} ${n(y)}`)
        .join(' ');
  }
  return d;
}

export type Trace = {
  /** Length at every input point. */
  at: number[];
  total: number;
  pointAt(length: number): Pt;
  /** How far the pen gets before it first goes below `y`. */
  lengthAtY(y: number): number;
};

/** Measures the same curve as `curve`, so no per-frame calls into SVG geometry are needed. */
export function trace(points: Pt[]): Trace {
  const lengths = [0];
  const samples: Pt[] = [points[0]];
  const lowest = [points[0][1]];
  const at = [0];
  for (let i = 0; i < points.length - 1; i++) {
    const bezier = controls(points, i);
    if (bezier) {
      const [a, b, c, d] = bezier;
      const steps = Math.max(4, Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) / 6));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const on = (k: 0 | 1) =>
          s === steps
            ? d[k]
            : u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
        const p: Pt = [on(0), on(1)];
        const prev = samples.at(-1)!;
        lengths.push(lengths.at(-1)! + Math.hypot(p[0] - prev[0], p[1] - prev[1]));
        samples.push(p);
        lowest.push(Math.max(lowest.at(-1)!, p[1]));
      }
    }
    at.push(lengths.at(-1)!);
  }
  const total = lengths.at(-1)!;
  /** First index whose value is above `v`, or the last one. */
  const above = (values: number[], v: number) => {
    let lo = 0;
    let hi = values.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (values[m] > v) hi = m;
      else lo = m + 1;
    }
    return lo;
  };
  return {
    at,
    total,
    pointAt(length) {
      if (length >= total) return samples.at(-1)!;
      const i = Math.max(1, above(lengths, length));
      const k = Math.max(0, length - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      const [p, q] = [samples[i - 1], samples[i]];
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    },
    lengthAtY: (y) => (y >= lowest.at(-1)! ? total : lengths[Math.max(0, above(lowest, y) - 1)]),
  };
}

export function buildStoryPath({
  width,
  top,
  past,
  nowHeight,
  upcoming,
}: {
  width: number;
  top: number;
  past: Block[];
  nowHeight: number;
  upcoming: Block[];
}): StoryPath {
  const size = columnOf(width).drawing;
  const mid = width / 2;
  const ink: Pt[] = [
    [4, top - 22],
    [width * 0.3, top - 28],
    [width * 0.62, top - 20],
    [width * 0.5, top - 8],
    [width * 0.2, top - 2],
  ];
  const dashed: Pt[] = [];
  const tops: number[] = [];
  const anchors: number[] = [];
  const steam: StoryPath['steam'] = [];
  let y = top;

  // Odd blocks are mirrored.
  const side = (index: number) => (x: number) => (index % 2 ? width - x : x);
  const draw = (line: Pt[], b: Block, x: (v: number) => number) => {
    const mirrored = x(0) !== 0;
    b.points.forEach(([px, py], j) => {
      const inside = j > 0 && j < b.points.length - 1;
      const at = b.upright && mirrored && inside ? 100 - px : px;
      line.push([x(8 + (at * size) / 100), y + (py * size) / 100]);
    });
  };

  past.forEach((b, i) => {
    const x = side(i);
    const h = Math.max(b.height, size + 30);
    tops.push(y);
    if (i > 0) ink.push([x(8), y - 4]); // come down along the edge, not across the drawing
    ink.push([x(4), y + size * 0.45]);
    anchors.push(ink.length);
    if (b.steam !== undefined) {
      const steamY = y + (b.steam * size) / 100;
      const paths = [26, 42, 58].map(
        (v) => `M${n(x(8 + (v * size) / 100))} ${n(steamY)}q-6-7 0-13t0-13`,
      );
      steam.push({ entry: i, paths });
    }
    draw(ink, b, x);
    ink.push([x(size * 0.92), y + size + 16], [x(size * 0.5), y + size + 34]);
    let wiggle = 0;
    for (let at = y + size + 90; at < y + h - 10; at += 60)
      ink.push([x(size * (wiggle++ % 2 ? 0.42 : 0.6)), at]);

    const lead = past[i + 1]?.leadHeight ?? 0;
    const below = lead && lead + LEAD_SPACE;
    const gap = Math.max(
      170 + Math.min(b.gapDays, 330) * 0.5,
      2 * below,
      lead && below + LOOP_ROOM,
    );
    // The line turns around above the lead, then leaves the text column before going down.
    const centre = y + h + (gap - below) / 2;
    if (gap > 170) {
      // A loop: in along the bottom, once around, out towards the next entry.
      const r = Math.min(gap * 0.13, 30);
      const turn = i % 2 ? -1 : 1;
      for (let t = 0; t <= 10; t++) {
        const angle = Math.PI * (0.5 - t * 0.2);
        ink.push([
          mid + turn * (Math.cos(angle) * r + (t - 5) * 2.4),
          centre + Math.sin(angle) * r,
        ]);
      }
    } else ink.push([mid, centre]);
    if (lead) ink.push([side(i + 1)(size * 0.8), y + h + gap - below - 12]);
    y += h + gap;
  });

  const x = side(past.length);
  tops.push(y);
  ink.push(
    [x(12), y + 10],
    [x(size * 0.3), y + 50],
    [x(size * 0.75), y + 38],
    [x(size * 0.6), y + 72],
  );
  const nowH = Math.max(nowHeight, 90);
  if (upcoming.length > 0) dashed.push(ink.at(-1)!, [x(size * 0.5), y + 100], [mid, y + nowH + 25]);
  y += nowH + 50;

  upcoming.forEach((b, i) => {
    const at = side(past.length + 1 + i);
    const h = Math.max(b.height, size + 30);
    tops.push(y);
    dashed.push([at(14), y - 4], [at(4), y + size * 0.45]);
    draw(dashed, b, at);
    if (i < upcoming.length - 1) dashed.push([at(size * 0.6), y + h - 5], [mid, y + h + 35]);
    y += h + 70;
  });

  return { ink, dashed, tops, anchors, steam, height: y + 40 };
}

/** Day shown when the pen has drawn `length`; marks are ordered. */
export function dayAt(length: number, marks: [length: number, day: number][]): number {
  const next = marks.findIndex(([at]) => at > length);
  if (next === 0) return marks[0][1];
  if (next === -1) return marks.at(-1)?.[1] ?? 1;
  const [from, a] = marks[next - 1];
  const [to, b] = marks[next];
  return Math.floor(a + ((b - a) * (length - from)) / (to - from));
}
