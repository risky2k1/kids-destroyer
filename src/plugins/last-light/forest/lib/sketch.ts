import { mulberry32 } from './random';

export const INK = '#f2f2ee';
export const FILL = '#141414';
export const BOIL_FRAMES = 3;

const TREE_TYPE_COUNT = 8;
const BUSH_TYPE_COUNT = 6;
const ART_SEED = 7;
const MAX_ART_BYTES = 40_000_000;
const MIN_PPU = 16;

export type Point = readonly [number, number];

export type SpriteFrame = {
  fill: HTMLCanvasElement;
  line: HTMLCanvasElement;
  /** `fill` tinted to the background, made on first use for foreground cut-outs. */
  shadow?: HTMLCanvasElement;
  wU: number;
  hU: number;
  ax: number;
};

export type TreeArt = { radius: number; frames: SpriteFrame[] };
export type BushArt = { frames: SpriteFrame[] };
export type Art = { trees: TreeArt[]; bushes: BushArt[] };

type SpineNode = readonly [number, number, number];
type Branch = { pts: Point[]; w: number };
type TreeDef = {
  spine: SpineNode[];
  branches: Branch[];
  roots: Point[][];
  minX: number;
  maxX: number;
  maxY: number;
  trunkR: number;
};
type BushDef = { pts: Point[]; r: number };

export function scribble(
  g: CanvasRenderingContext2D,
  pts: readonly Point[],
  rng: () => number,
  jit: number,
  width: number,
  passes = 2,
  overshoot = true,
): void {
  if (pts.length === 0) return;
  for (let p = 0; p < passes; p++) {
    g.lineWidth = width * (0.7 + rng() * 0.6);
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const x = pts[i][0] + (rng() - 0.5) * jit;
      const y = pts[i][1] + (rng() - 0.5) * jit;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    if (overshoot && pts.length >= 2 && rng() < 0.5) {
      const a = pts[pts.length - 2];
      const b = pts[pts.length - 1];
      g.lineTo(b[0] + (b[0] - a[0]) * 0.25, b[1] + (b[1] - a[1]) * 0.25);
    }
    g.stroke();
  }
}

function makeTreeDef(rng: () => number): TreeDef {
  const h = 6 + rng() * 5;
  const lean = (rng() - 0.5) * 1.4;
  const w0 = 0.32 + rng() * 0.18;
  const spine: SpineNode[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    spine.push([lean * t * t + Math.sin(t * 5 + rng() * 2) * 0.25, t * h, w0 * (1 - t * 0.8)]);
  }

  const branches: Branch[] = [];
  const branch = (x: number, y: number, ang: number, len: number, depth: number): void => {
    const pts: Point[] = [[x, y]];
    let a = ang;
    let cx = x;
    let cy = y;
    for (let i = 0; i < 4; i++) {
      a += (rng() - 0.5) * 0.9;
      cx += (Math.cos(a) * len) / 4;
      cy += (Math.sin(a) * len) / 4;
      pts.push([cx, cy]);
    }
    branches.push({ pts, w: 0.09 * depth + 0.03 });
    if (depth > 0) {
      for (let k = 0; k < 2; k++) {
        if (rng() < 0.8) {
          const p = pts[1 + Math.floor(rng() * 3)];
          branch(p[0], p[1], a + (rng() - 0.5) * 1.6, len * 0.55, depth - 1);
        }
      }
    }
  };

  const nb = 4 + Math.floor(rng() * 4);
  for (let i = 0; i < nb; i++) {
    const s = spine[3 + Math.floor(rng() * 5)];
    const side = rng() < 0.5 ? -1 : 1;
    branch(s[0], s[1], Math.PI / 2 - side * (0.5 + rng() * 0.9), 1.6 + rng() * 2.2, 2);
  }

  const roots: Point[][] = [];
  for (let i = 0; i < 3; i++) {
    const s = (rng() - 0.5) * 2;
    roots.push([
      [0, 0.5],
      [s * 0.4, 0.15],
      [s * 0.9, -0.05],
    ]);
  }

  let minX = -1;
  let maxX = 1;
  let maxY = h;
  for (const b of branches) {
    for (const p of b.pts) {
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      maxY = Math.max(maxY, p[1]);
    }
  }
  for (const s of spine) {
    minX = Math.min(minX, s[0] - s[2]);
    maxX = Math.max(maxX, s[0] + s[2]);
  }

  return {
    spine,
    branches,
    roots,
    minX: minX - 0.4,
    maxX: maxX + 0.4,
    maxY: maxY + 0.4,
    trunkR: w0,
  };
}

function makeBushDef(rng: () => number): BushDef {
  const n = 5 + Math.floor(rng() * 4);
  const r = 0.5 + rng() * 0.5;
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n);
    pts.push([Math.cos(a) * r * (1 + rng() * 0.3), Math.sin(a) * r * (0.7 + rng() * 0.6) * 1.2]);
  }
  return { pts, r };
}

function estimateArtBytes(
  trees: readonly TreeDef[],
  bushes: readonly BushDef[],
  ppu: number,
): number {
  let pixels = 0;
  for (const d of trees) {
    pixels +=
      Math.ceil((d.maxX - d.minX) * ppu) * Math.ceil((d.maxY + 0.3) * ppu) * BOIL_FRAMES * 2;
  }
  for (const d of bushes) {
    pixels += Math.ceil(d.r * 3 * ppu) * Math.ceil(d.r * 2.4 * ppu) * BOIL_FRAMES * 2;
  }
  return pixels * 4;
}

function capPixelsPerUnit(
  trees: readonly TreeDef[],
  bushes: readonly BushDef[],
  requested: number,
): number {
  let ppu = Math.max(MIN_PPU, requested);
  let bytes = estimateArtBytes(trees, bushes, ppu);
  if (bytes <= MAX_ART_BYTES) return ppu;

  ppu = Math.max(1, ppu * Math.sqrt(MAX_ART_BYTES / bytes) * 0.98);
  bytes = estimateArtBytes(trees, bushes, ppu);
  while (bytes > MAX_ART_BYTES && ppu > 1) {
    ppu = Math.max(1, ppu - 0.5);
    bytes = estimateArtBytes(trees, bushes, ppu);
  }
  return ppu;
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function renderTree(def: TreeDef, seed: number, ppu: number): SpriteFrame {
  const rng = mulberry32(seed);
  const wU = def.maxX - def.minX;
  const hU = def.maxY + 0.3;
  const wPx = Math.ceil(wU * ppu);
  const hPx = Math.ceil(hU * ppu);
  const fill = createCanvas(wPx, hPx);
  const line = createCanvas(wPx, hPx);

  const tx = (x: number) => (x - def.minX) * ppu;
  const ty = (y: number) => (def.maxY - y) * ppu;
  const toPt = (p: Point): Point => [tx(p[0]), ty(p[1])];
  const unit = ppu / 42;
  const jit = 3 * unit;
  const stroke = Math.max(1.5, ppu * 0.032);

  const layers: readonly [HTMLCanvasElement, string, boolean][] = [
    [fill, FILL, true],
    [line, INK, false],
  ];
  for (const [canvas, color, isFill] of layers) {
    const g = canvas.getContext('2d');
    if (!g) continue;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = color;
    g.fillStyle = color;

    const left: Point[] = def.spine.map((s) => [tx(s[0] - s[2]), ty(s[1])]);
    const right: Point[] = def.spine.map((s) => [tx(s[0] + s[2]), ty(s[1])]);

    if (isFill) {
      const outline = [...left, ...[...right].reverse()];
      g.beginPath();
      g.moveTo(outline[0][0], outline[0][1]);
      for (let i = 1; i < outline.length; i++) g.lineTo(outline[i][0], outline[i][1]);
      g.closePath();
      g.fill();
    }

    for (const b of def.branches) {
      scribble(
        g,
        b.pts.map(toPt),
        rng,
        jit,
        isFill ? b.w * 2 * ppu : stroke * 0.95,
        isFill ? 1 : 2,
      );
    }

    if (!isFill) {
      scribble(g, left, rng, jit, stroke * 1.1, 2);
      scribble(g, right, rng, jit, stroke * 1.1, 2);
      for (let i = 0; i < 3; i++) {
        const s = def.spine[1 + Math.floor(rng() * 5)];
        const x = tx(s[0] + (rng() - 0.5) * s[2]);
        const y = ty(s[1]);
        scribble(
          g,
          [
            [x, y],
            [x + 2 * unit, y + 9 * unit],
          ],
          rng,
          2 * unit,
          stroke * 0.65,
          1,
        );
      }
    }

    for (const r of def.roots) {
      scribble(g, r.map(toPt), rng, jit, isFill ? 10 * unit : stroke * 0.95, isFill ? 1 : 2);
    }
  }

  return { fill, line, wU, hU, ax: -def.minX / wU };
}

function renderBush(def: BushDef, seed: number, ppu: number): SpriteFrame {
  const rng = mulberry32(seed);
  const wU = def.r * 3;
  const hU = def.r * 2.4;
  const wPx = Math.ceil(wU * ppu);
  const hPx = Math.ceil(hU * ppu);
  const fill = createCanvas(wPx, hPx);
  const line = createCanvas(wPx, hPx);

  const toPt = (p: Point): Point => [(p[0] + wU / 2) * ppu, (hU - 0.1 - p[1]) * ppu];
  const unit = ppu / 42;
  const stroke = Math.max(1.5, ppu * 0.032);

  const fg = fill.getContext('2d');
  if (fg) {
    fg.fillStyle = FILL;
    const mapped = def.pts.map(toPt);
    fg.beginPath();
    fg.moveTo(mapped[0][0], mapped[0][1]);
    for (let i = 1; i < mapped.length; i++) fg.lineTo(mapped[i][0], mapped[i][1]);
    fg.closePath();
    fg.fill();
  }

  const lg = line.getContext('2d');
  if (lg) {
    lg.strokeStyle = INK;
    lg.lineCap = 'round';
    lg.lineJoin = 'round';
    const pts: Point[] = [];
    for (let i = 0; i < def.pts.length - 1; i++) {
      const a = def.pts[i];
      const b = def.pts[i + 1];
      pts.push(toPt(a), toPt([((a[0] + b[0]) / 2) * 1.12, ((a[1] + b[1]) / 2) * 1.12]));
    }
    pts.push(toPt(def.pts[def.pts.length - 1]));
    scribble(lg, pts, rng, 3 * unit, stroke * 0.9, 2);
  }

  return { fill, line, wU, hU, ax: 0.5 };
}

export function buildArt(pixelsPerUnit: number): Art {
  const rng = mulberry32(ART_SEED);
  const treeDefs: TreeDef[] = [];
  const bushDefs: BushDef[] = [];
  for (let i = 0; i < TREE_TYPE_COUNT; i++) treeDefs.push(makeTreeDef(rng));
  for (let i = 0; i < BUSH_TYPE_COUNT; i++) bushDefs.push(makeBushDef(rng));

  const ppu = capPixelsPerUnit(treeDefs, bushDefs, pixelsPerUnit);
  const trees: TreeArt[] = treeDefs.map((def, i) => ({
    radius: def.trunkR,
    frames: [0, 1, 2].map((k) => renderTree(def, i * 31 + k * 977, ppu)),
  }));
  const bushes: BushArt[] = bushDefs.map((def, i) => ({
    frames: [0, 1, 2].map((k) => renderBush(def, i * 17 + k * 331, ppu)),
  }));
  return { trees, bushes };
}

export function releaseArt(art: Art): void {
  const releaseFrames = (frames: readonly SpriteFrame[]) => {
    for (const f of frames) {
      f.fill.width = 0;
      f.fill.height = 0;
      f.line.width = 0;
      f.line.height = 0;
      if (f.shadow) {
        f.shadow.width = 0;
        f.shadow.height = 0;
      }
    }
  };
  for (const t of art.trees) releaseFrames(t.frames);
  for (const b of art.bushes) releaseFrames(b.frames);
}

/** The frame's fill tinted to `color`, cached on the frame. */
export function shadowOf(frame: SpriteFrame, color: string): HTMLCanvasElement {
  if (frame.shadow) return frame.shadow;
  const c = document.createElement('canvas');
  c.width = frame.fill.width;
  c.height = frame.fill.height;
  const g = c.getContext('2d');
  if (g) {
    g.drawImage(frame.fill, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
  }
  frame.shadow = c;
  return c;
}
