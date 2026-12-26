import { describe, expect, it } from 'vitest';
import { DOODLES, provinceDoodle } from './doodles';
import {
  buildStoryPath,
  columnOf,
  curve,
  dayAt,
  LEAD_SPACE,
  trace,
  type Block,
  type Pt,
} from './penPath';

const block = (over: Partial<Block> = {}): Block => ({
  height: 150,
  points: DOODLES.cup,
  gapDays: 30,
  leadHeight: 0,
  ...over,
});
const expectShape = (points: Pt[]) => {
  expect(points[0][0]).toBe(0);
  expect(points.at(-1)![0]).toBe(100);
  for (const [x, y] of points)
    expect(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${x},${y}`).toBe(true);
};

describe('drawings', () => {
  it.each(Object.entries(DOODLES))('%s runs left to right inside its box', (_, points) =>
    expectShape(points),
  );

  it('fits a province outline into the box, whatever its size', () => {
    const ring: Pt[] = [
      [500, 100],
      [900, 300],
      [700, 400],
      [650, 700],
      [480, 300],
      [500, 100],
    ];
    expectShape(
      provinceDoodle([
        [
          [0, 0],
          [1, 1],
          [0, 0],
        ],
        ring,
      ]),
    );
  });
});

it('curve survives repeated points', () => {
  const d = curve([
    [0, 0],
    [5, 5],
    [5, 5],
    [5, 5],
    [10, 0],
  ]);
  expect(d).toMatch(/^M0 0C/);
  expect(d).not.toContain('NaN');
  expect(curve([])).toBe('');
});

it('curve does not overshoot a short segment after a long one', () => {
  const line = trace([
    [0, 0],
    [600, 0],
    [610, 0],
    [610, 40],
  ]);
  for (let l = 0; l < line.total; l++) expect(line.pointAt(l)[0]).toBeLessThan(613);
});

describe.each([328, 640])('buildStoryPath at width %i', (width) => {
  const build = (past: Block[], upcoming: Block[] = []) =>
    buildStoryPath({ width, top: 300, past, nowHeight: 90, upcoming });

  it('never overlaps blocks, however tall', () => {
    const heights = [150, 900, 150, 900];
    const { tops, height } = build(
      heights.map((h) => block({ height: h })),
      [block(), block()],
    );
    expect(tops).toHaveLength(7); // four past, today, two upcoming
    const all = [...heights, 90, 150, 150];
    tops.forEach((top, i) => expect(tops[i + 1] ?? height).toBeGreaterThanOrEqual(top + all[i]));
  });

  it('keeps the line in its own column next to the text', () => {
    const past = [block(), block({ height: 900 }), block({ height: 400 })];
    const { ink, tops } = build(past);
    const { text } = columnOf(width);
    past.forEach((b, i) => {
      const beside = ink.filter(([, y]) => y >= tops[i] && y <= tops[i] + b.height);
      expect(beside.length).toBeGreaterThan(5);
      for (const [x] of beside)
        expect(i % 2 ? x > text : x < width - text, `block ${i} x=${x}`).toBe(true);
    });
  });

  it('spaces entries by time, up to a limit, and leaves room for a long lead', () => {
    const gap = (first: Partial<Block>, second: Partial<Block> = {}) => {
      const { tops } = build([block({ height: 400, ...first }), block(second)]);
      return tops[1] - tops[0] - 400;
    };
    expect(gap({ gapDays: 0 })).toBe(170);
    expect(gap({ gapDays: 100 })).toBe(220);
    expect(gap({ gapDays: 330 })).toBe(335);
    expect(gap({ gapDays: 5000 })).toBe(335);
    expect(gap({ gapDays: 0 }, { leadHeight: 180 })).toBeGreaterThanOrEqual(2 * 180);
  });

  it.each([0, 5, 30, 400])('never runs through a lead, %i days apart', (gapDays) => {
    for (const leadHeight of [26, 44, 78, 180]) {
      const past = [0, 1, 2].map((i) => block({ gapDays, leadHeight: i && leadHeight }));
      const { ink, tops } = build(past);
      const { text } = columnOf(width);
      const line = trace(ink);
      for (let l = 0; l < line.total; l += 2) {
        const [x, y] = line.pointAt(l);
        for (const i of [1, 2]) {
          const bottom = tops[i] - LEAD_SPACE;
          const inside =
            y > bottom - leadHeight && y < bottom && (i % 2 ? x < text : x > width - text);
          expect(inside, `lead ${i} (${leadHeight}px) at ${x},${y}`).toBe(false);
        }
      }
    }
  });

  it('marks where each drawing starts', () => {
    const { ink, anchors, tops } = build([block(), block()]);
    anchors.forEach((a, i) => expect(ink[a][1]).toBeGreaterThanOrEqual(tops[i]));
    expect(anchors[1]).toBeGreaterThan(anchors[0]);
  });

  it('mirrors drawings on the right, but never a map', () => {
    const points: Pt[] = [
      [0, 90],
      [10, 50],
      [90, 20],
      [100, 90],
    ];
    const middle = (upright: boolean) => {
      const { ink, anchors } = build([block(), block({ points, upright })]);
      return [ink[anchors[1] + 1][0], ink[anchors[1] + 2][0]];
    };
    const [a, b] = middle(false);
    expect(a).toBeGreaterThan(b);
    const [west, east] = middle(true);
    expect(west).toBeLessThan(east);
  });

  it('still draws a line for an empty story', () => {
    const { ink, dashed, tops, anchors } = build([]);
    expect(ink.length).toBeGreaterThan(4);
    expect(dashed).toEqual([]);
    expect(tops).toHaveLength(1);
    expect(anchors).toEqual([]);
  });
});

it('dayAt climbs steadily, clamps, and copes with same-day entries', () => {
  const marks: [number, number][] = [
    [100, 1],
    [200, 10],
    [300, 10],
    [300, 10],
    [400, 20],
  ];
  expect(dayAt(0, marks)).toBe(1);
  expect(dayAt(150, marks)).toBe(5);
  expect(dayAt(250, marks)).toBe(10);
  expect(dayAt(999, marks)).toBe(20);
  let last = 0;
  for (let l = 0; l <= 450; l += 5) {
    const day = dayAt(l, marks);
    expect(day).toBeGreaterThanOrEqual(last);
    last = day;
  }
  expect(dayAt(50, [[100, 7]])).toBe(7);
});

describe('trace', () => {
  it('knows the length at every point and follows the curve', () => {
    const t = trace([
      [0, 0],
      [30, 0],
      [30, 0],
      [60, 0],
      [60, 40],
    ]);
    expect(t.at).toHaveLength(5);
    expect(t.at[0]).toBe(0);
    expect(t.at[2]).toBe(t.at[1]); // a repeated point adds nothing
    expect(t.total).toBe(t.at[4]);
    expect(t.total).toBeGreaterThanOrEqual(100);
    expect(t.total).toBeLessThan(110);
    expect(t.pointAt(0)).toEqual([0, 0]);
    expect(t.pointAt(1e9)).toEqual([60, 40]);
    expect(t.pointAt(15)[1]).toBeCloseTo(0, 0);
  });

  it('finds how far to draw for a scroll position, finishing loops that go back up', () => {
    const t = trace([
      [0, 0],
      [0, 100],
      [50, 50],
      [100, 100],
      [100, 200],
    ]);
    expect(t.lengthAtY(-5)).toBe(0);
    expect(t.lengthAtY(1e9)).toBe(t.total);
    // Just below 100 the pen has been down, up and down again.
    expect(t.lengthAtY(115)).toBeGreaterThan(t.at[3]);
    expect(t.lengthAtY(60)).toBeLessThan(t.at[1]);
  });
});
