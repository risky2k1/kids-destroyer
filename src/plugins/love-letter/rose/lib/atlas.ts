export interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AtlasLayout {
  tiles: Tile[];
  width: number;
  height: number;
}

export const ATLAS_TILE_HEIGHT = 128;
export const ATLAS_MAX_TILE_WIDTH = 1024;
export const ATLAS_WIDTH = 4096;
export const ATLAS_FONT =
  '"Noto Sans", "Noto Sans CJK SC", "Noto Sans CJK KR", "Noto Sans CJK JP", system-ui, sans-serif';

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

export function layoutTiles(
  widths: number[],
  tileHeight: number,
  maxTileWidth: number,
  atlasWidth: number,
): AtlasLayout {
  const tiles: Tile[] = [];
  let cursorX = 0;
  let cursorY = 0;

  for (const rawWidth of widths) {
    const w = Math.max(1, Math.min(Math.ceil(rawWidth), maxTileWidth, atlasWidth));
    if (cursorX + w > atlasWidth) {
      cursorX = 0;
      cursorY += tileHeight;
    }
    tiles.push({ x: cursorX, y: cursorY, w, h: tileHeight });
    cursorX += w;
  }

  const usedHeight = tiles.length === 0 ? tileHeight : cursorY + tileHeight;
  const height = nextPowerOfTwo(Math.max(tileHeight, usedHeight));

  return { tiles, width: atlasWidth, height };
}

export function buildAtlas(texts: string[]): {
  canvas: HTMLCanvasElement;
  layout: AtlasLayout;
  index: Map<string, number>;
} {
  const unique: string[] = [];
  const index = new Map<string, number>();
  for (const text of texts) {
    if (!index.has(text)) {
      index.set(text, unique.length);
      unique.push(text);
    }
  }

  const canvas = document.createElement('canvas');
  const measureCtx = canvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('Could not acquire 2D canvas context for text atlas');
  }

  const fontSize = Math.round(ATLAS_TILE_HEIGHT * 0.72);
  const padX = 30;
  const padY = 6;
  const font = `600 ${fontSize}px ${ATLAS_FONT}`;
  measureCtx.font = font;

  const widths = unique.map((text) => {
    const metrics = measureCtx.measureText(text);
    return Math.ceil(metrics.width) + padX * 2;
  });

  const layout = layoutTiles(widths, ATLAS_TILE_HEIGHT, ATLAS_MAX_TILE_WIDTH, ATLAS_WIDTH);
  canvas.width = layout.width;
  canvas.height = layout.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for text atlas');
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < unique.length; i++) {
    const tile = layout.tiles[i];
    const maxTextWidth = Math.max(1, tile.w - padX * 2);
    // Shrink uniformly and centre on ink, so tall marks (Arabic, Burmese) stay inside the tile
    const ink = ctx.measureText(unique[i]);
    const ascent = ink.actualBoundingBoxAscent;
    const descent = ink.actualBoundingBoxDescent;
    const fit = Math.min(
      1,
      maxTextWidth / ink.width,
      (tile.h - padY * 2) / Math.max(1, ascent + descent),
    );
    const overflows = Math.max(ascent, descent) > tile.h * 0.5 - padY;
    const cy = overflows ? ((ascent - descent) * fit) / 2 : 0;

    // Pass 1: soft luminous halo behind glyph (padX = 30 keeps blur inside tile)
    ctx.save();
    ctx.translate(tile.x + tile.w * 0.5, tile.y + tile.h * 0.5 + cy);
    ctx.scale(fit, fit);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
    ctx.shadowBlur = 10;
    ctx.fillText(unique[i], 0, 0);

    // Pass 2: crisp white core glyph for close-zoom readability
    ctx.fillStyle = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.fillText(unique[i], 0, 0);
    ctx.restore();
  }

  return { canvas, layout, index };
}
