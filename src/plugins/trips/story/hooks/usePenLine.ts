'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { daysBetween } from '../lib/entries';
import {
  buildStoryPath,
  columnOf,
  curve,
  dayAt,
  LEAD_SPACE,
  trace,
  type Block,
  type StoryPath,
  type Trace,
} from '../lib/penPath';
import type { StoryPage } from '../lib/types';

export type Drawing = Pick<Block, 'points' | 'upright' | 'steam'>;

type Layout = {
  path: StoryPath;
  width: number;
  ink: string;
  dashed: string;
  trace: Trace;
  marks: [length: number, day: number][];
  /** Pen length at which each block, lead and steam group shows up. */
  blockAt: number[];
  leadAt: Map<string, number>;
  steamAt: number[];
};

const TOP = 60; // room for the first stroke
const PEN_LINE = 0.68; // where on the screen the pen writes
const QUIET = '(prefers-reduced-motion: reduce)';

const blocksOf = (lane: HTMLElement) => [...lane.querySelectorAll<HTMLElement>('[data-block]')];
const leadsOf = (lane: HTMLElement) => [...lane.querySelectorAll<HTMLElement>('[data-lead]')];

/** Moves the text next to the line and builds the line around the measured text. */
function arrange(lane: HTMLElement, story: StoryPage, today: string, drawings: Drawing[]): Layout {
  const width = lane.clientWidth;
  lane.style.setProperty('--story-text', `${columnOf(width).text}px`);
  lane.dataset.drawn = '';
  const blocks = blocksOf(lane);
  const leads = leadsOf(lane);
  const heights = blocks.map((el) => el.offsetHeight);
  const leadHeights = new Map(leads.map((el) => [el.dataset.lead!, el.offsetHeight]));

  const { past, upcoming } = story;
  const block = (i: number, drawing: Drawing, gapDays: number): Block => ({
    ...drawing,
    height: heights[i],
    gapDays,
    leadHeight: leadHeights.get(String(i)) ?? 0,
  });
  const path = buildStoryPath({
    width,
    top: TOP,
    past: past.map(({ trip }, i) =>
      block(i, drawings[i], daysBetween(trip.startDate!, past[i + 1]?.trip.startDate ?? today)),
    ),
    nowHeight: heights[past.length],
    upcoming: upcoming.map((_, i) => block(past.length + 1 + i, drawings[past.length + i], 0)),
  });

  lane.style.height = `${path.height}px`;
  blocks.forEach((el, i) => (el.style.top = `${path.tops[i]}px`));
  const line = trace(path.ink);
  const leadAt = new Map<string, number>();
  for (const el of leads) {
    const key = el.dataset.lead!;
    const top = path.tops[Number(key)] - LEAD_SPACE - leadHeights.get(key)!;
    el.style.top = `${top}px`;
    leadAt.set(key, line.lengthAtY(top));
  }

  const starts = path.anchors.map((a) => line.at[a]);
  const marks = past.flatMap(({ day }, i): Layout['marks'] =>
    day === null ? [] : [[starts[i], day]],
  );
  if (story.todayDay !== null) {
    // Count from day 1, after anything that happened before the start.
    const before = past.findLastIndex(({ day }) => day === null);
    marks.unshift([before < 0 ? 0 : starts[before], 1]);
    marks.push([line.total, story.todayDay]);
  }
  return {
    path,
    width,
    ink: curve(path.ink),
    dashed: curve(path.dashed),
    trace: line,
    marks,
    blockAt: [
      ...starts,
      line.at[path.ink.length - 4], // the last four points belong to today
      ...upcoming.map(() => line.total),
    ],
    leadAt,
    steamAt: path.steam.map(
      ({ entry }) => line.at[path.anchors[entry] + drawings[entry].points.length - 1],
    ),
  };
}

/**
 * The line that draws itself while scrolling. React renders the paths; every frame only touches
 * the dash offset, the pen, the counter and a few attributes.
 */
export function usePenLine(story: StoryPage, today: string, drawings: Drawing[]) {
  const lane = useRef<HTMLDivElement>(null);
  const ink = useRef<SVGPathElement>(null);
  const pen = useRef<SVGGElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const drawn = useRef(0);
  const [layout, setLayout] = useState<Layout | null>(null);

  useLayoutEffect(() => {
    const el = lane.current!;
    let gone = false;
    let measured = '';
    const measure = () => {
      if (gone || el.clientWidth === 0) return;
      const next = arrange(el, story, today, drawings);
      // Placing the text resizes the lane, which reports back here once more.
      const key = [next.width, next.ink, next.dashed, ...next.path.tops].join();
      if (key === measured) return;
      measured = key;
      setLayout(next);
    };
    // Reports every element once right away, before the first paint.
    const observer = new ResizeObserver(measure);
    for (const target of [el, ...blocksOf(el), ...leadsOf(el)]) observer.observe(target);
    void document.fonts.ready.then(measure);
    return () => {
      gone = true;
      observer.disconnect();
    };
  }, [story, today, drawings]);

  useLayoutEffect(() => {
    if (!layout) return;
    const el = lane.current!;
    const line = layout.trace;
    const blocks = blocksOf(el);
    const leads = leadsOf(el);
    const steam = [...el.querySelectorAll<SVGGElement>('[data-steam]')];
    const quiet = window.matchMedia(QUIET);

    const goal = () => {
      const page = document.documentElement;
      if (window.scrollY + window.innerHeight >= page.scrollHeight - 2) return line.total;
      return line.lengthAtY(window.innerHeight * PEN_LINE - el.getBoundingClientRect().top);
    };
    // What the pen has reached stays readable when scrolling back up.
    const reach = (node: Element, at: number) => {
      if (drawn.current >= at) node.setAttribute('data-reached', '');
    };
    const paint = () => {
      const length = drawn.current;
      const [x, y] = line.pointAt(length);
      ink.current!.style.strokeDashoffset = String(line.total - length);
      pen.current!.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      if (counter.current && layout.marks.length > 0)
        counter.current.textContent = `Ngày ${dayAt(length, layout.marks)}`;
      blocks.forEach((node, i) => reach(node, layout.blockAt[i]));
      leads.forEach((node) => reach(node, layout.leadAt.get(node.dataset.lead!) ?? 0));
      steam.forEach((node, i) => node.toggleAttribute('data-on', length >= layout.steamAt[i]));
    };

    let frame = 0;
    const step = () => {
      frame = 0;
      const to = goal();
      const left = to - drawn.current;
      const stride = Math.max(5, Math.abs(left) * 0.06);
      drawn.current =
        quiet.matches || Math.abs(left) <= stride ? to : drawn.current + Math.sign(left) * stride;
      paint();
      if (drawn.current !== to) wake();
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    drawn.current = Math.min(drawn.current, line.total);
    paint();
    wake();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, [layout]);

  return { layout, lane, ink, pen, counter };
}
