/** An SVG viewBox as numbers. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function parseBox(viewBox: string): Box {
  const [x, y, w, h] = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  return { x, y, w, h };
}

export const boxString = (b: Box) => `${b.x} ${b.y} ${b.w} ${b.h}`;

export function unionBox(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}

/** SVG units per screen pixel for a viewBox drawn with preserveAspectRatio "xMidYMid meet". */
export const unitsPerPx = (b: Box, width: number, height: number) =>
  Math.max(b.w / width, b.h / height);

/** Screen point → SVG point, for an element showing `b` centred ("xMidYMid meet"). */
export function clientToSvg(
  b: Box,
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): [number, number] {
  const k = unitsPerPx(b, rect.width, rect.height);
  return [
    b.x + b.w / 2 + (clientX - rect.left - rect.width / 2) * k,
    b.y + b.h / 2 + (clientY - rect.top - rect.height / 2) * k,
  ];
}

/** Keeps the view inside `bounds`; an axis larger than the bounds is centred on them. */
export function clampBox(b: Box, bounds: Box): Box {
  const axis = (pos: number, size: number, min: number, span: number) =>
    size >= span ? min + (span - size) / 2 : Math.min(Math.max(pos, min), min + span - size);
  return { ...b, x: axis(b.x, b.w, bounds.x, bounds.w), y: axis(b.y, b.h, bounds.y, bounds.h) };
}

/** Scales the view by `factor` (<1 zooms in) around an SVG point that stays put. */
export function zoomAt(
  b: Box,
  factor: number,
  [ax, ay]: [number, number],
  bounds: Box,
  minW: number,
): Box {
  const maxW = Math.max(bounds.w, (bounds.h * b.w) / b.h);
  const w = Math.min(Math.max(b.w * factor, minW), maxW);
  const r = w / b.w;
  return clampBox({ x: ax - (ax - b.x) * r, y: ay - (ay - b.y) * r, w, h: b.h * r }, bounds);
}

export const panBy = (b: Box, dx: number, dy: number, bounds: Box) =>
  clampBox({ ...b, x: b.x + dx, y: b.y + dy }, bounds);
