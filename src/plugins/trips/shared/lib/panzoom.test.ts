import { describe, expect, it } from 'vitest';
import { clampBox, clientToSvg, panBy, parseBox, unionBox, unitsPerPx, zoomAt } from './panzoom';

const B = { x: 0, y: 0, w: 1000, h: 1000 };
const rect = { left: 100, top: 50, width: 500, height: 500 };

describe('parseBox / unionBox', () => {
  it('parses an SVG viewBox string', () => {
    expect(parseBox('-10 -10 1020 1075')).toEqual({ x: -10, y: -10, w: 1020, h: 1075 });
  });
  it('covers both boxes', () => {
    expect(unionBox({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: -5, w: 10, h: 10 })).toEqual({
      x: 0,
      y: -5,
      w: 15,
      h: 15,
    });
  });
});

describe('unitsPerPx / clientToSvg', () => {
  it('uses the tighter axis, like preserveAspectRatio meet', () => {
    expect(unitsPerPx({ x: 0, y: 0, w: 1000, h: 500 }, 500, 500)).toBe(2);
  });
  it('maps the element centre to the viewBox centre and scales offsets', () => {
    expect(clientToSvg(B, rect, 350, 300)).toEqual([500, 500]);
    expect(clientToSvg(B, rect, 100, 50)).toEqual([0, 0]);
  });
});

describe('zoomAt', () => {
  it('keeps the anchor point where it was', () => {
    const v = zoomAt(B, 0.5, [250, 250], B, 50);
    expect(v).toEqual({ x: 125, y: 125, w: 500, h: 500 });
  });
  it('stops at the minimum width', () => {
    expect(zoomAt(B, 0.001, [500, 500], B, 50).w).toBe(50);
  });
  it('never zooms out past the bounds and recentres there', () => {
    const v = zoomAt({ x: 400, y: 400, w: 100, h: 100 }, 100, [450, 450], B, 50);
    expect(v).toEqual({ x: 0, y: 0, w: 1000, h: 1000 });
  });
});

describe('panBy / clampBox', () => {
  it('moves the view', () => {
    expect(panBy({ x: 100, y: 100, w: 200, h: 200 }, 50, -20, B)).toEqual({
      x: 150,
      y: 80,
      w: 200,
      h: 200,
    });
  });
  it('cannot drag the map out of the frame', () => {
    expect(panBy({ x: 100, y: 100, w: 200, h: 200 }, -500, 5000, B)).toEqual({
      x: 0,
      y: 800,
      w: 200,
      h: 200,
    });
  });
  it('centres an axis that is wider than the bounds', () => {
    expect(clampBox({ x: 300, y: 0, w: 1200, h: 600 }, B)).toEqual({
      x: -100,
      y: 0,
      w: 1200,
      h: 600,
    });
  });
});
