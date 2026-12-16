import { describe, expect, it } from 'vitest';
import { layoutTiles } from './atlas';

describe('atlas layout', () => {
  it('packs tiles without overlap inside the atlas width', () => {
    const widths = [320, 480, 290, 610, 520, 700, 410, 390, 820];
    const layout = layoutTiles(widths, 128, 1024, 2048);

    expect(layout.tiles).toHaveLength(widths.length);
    expect(layout.width).toBe(2048);

    for (let i = 0; i < layout.tiles.length; i++) {
      const a = layout.tiles[i];
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.y).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w).toBeLessThanOrEqual(layout.width);
      expect(a.y + a.h).toBeLessThanOrEqual(layout.height);

      for (let j = i + 1; j < layout.tiles.length; j++) {
        const b = layout.tiles[j];
        const separated =
          a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(separated).toBe(true);
      }
    }
  });

  it('clamps a very long phrase to maxTileWidth', () => {
    const layout = layoutTiles([5000], 128, 1024, 2048);
    expect(layout.tiles[0].w).toBe(1024);
    expect(layout.tiles[0].h).toBe(128);
  });

  it('height is a power of two that fits all rows', () => {
    const widths = Array.from({ length: 12 }, () => 800);
    const layout = layoutTiles(widths, 128, 1024, 2048);

    expect(layout.height & (layout.height - 1)).toBe(0);
    expect(layout.height).toBeGreaterThanOrEqual(128);

    const maxBottom = Math.max(...layout.tiles.map((t) => t.y + t.h));
    expect(layout.height).toBeGreaterThanOrEqual(maxBottom);
  });
});
