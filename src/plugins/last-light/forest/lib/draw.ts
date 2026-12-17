import { type Camera, type Projected, project, spriteHeight } from './camera';
import { hash2, mulberry32 } from './random';
import { type Art, BOIL_FRAMES, INK, shadowOf, type SpriteFrame } from './sketch';
import { type PlayerState, drawWanderer } from './wanderer';
import { type Watcher, isBlinking } from './watcher';
import { type World, chunksAround } from './world';

export type { PlayerState } from './wanderer';

const BG = '#080808';
const FOG_COUNT = 7;
const DUST_COUNT = 26;
const FG_CUTOFF = 2.2;
const VIEW_QUERY_AHEAD = 6;
const VIEW_QUERY_RADIUS = 22;

export type FrameState = {
  cam: Camera;
  camX: number;
  camZ: number;
  world: World;
  art: Art;
  player: PlayerState;
  watcher: Watcher;
  time: number;
  boilFrame: number;
  reach: number;
  reducedMotion: boolean;
};

type FogBlob = { x0: number; y: number; r: number; v: number; a: number };
type DustMote = { y0: number; v: number };

const FOG_BLOBS: readonly FogBlob[] = (() => {
  const rng = mulberry32(41);
  return Array.from({ length: FOG_COUNT }, () => ({
    x0: rng(),
    y: 0.2 + rng() * 0.8,
    r: 0.3 + rng() * 0.4,
    v: 0.004 + rng() * 0.01,
    a: 0.025 + rng() * 0.03,
  }));
})();

const DUST_MOTES: readonly DustMote[] = (() => {
  const rng = mulberry32(97);
  return Array.from({ length: DUST_COUNT }, () => ({
    y0: rng() * 2.4,
    v: rng(),
  }));
})();

type DrawItem =
  | { kind: 'player'; p: Projected }
  | {
      kind: 'sprite';
      p: Projected;
      x: number;
      z: number;
      phase: number;
      frames: readonly SpriteFrame[];
    };

function lightAt(x: number, z: number, player: PlayerState, reach: number): number {
  const d = Math.hypot(x - player.x, z - player.z) / reach;
  return d >= 1 ? 0 : Math.pow(1 - d, 1.4);
}

function drawEyes(ctx: CanvasRenderingContext2D, cam: Camera, watcher: Watcher): void {
  if (watcher.phase === 'idle' || watcher.alpha <= 0) return;
  const p = project(cam, watcher.x, 1.5, watcher.z);
  if (!p) return;
  const blink = isBlinking(watcher);
  const alpha = Math.min(1, Math.max(0, watcher.alpha));
  ctx.fillStyle = `rgba(242,242,238,${alpha})`;
  const r = Math.max(1.6, p.s * 0.035);
  const gap = p.s * 0.09;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(p.x + sx * gap, p.y, r * 1.3, blink ? 0.4 : r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFrame(ctx: CanvasRenderingContext2D, s: FrameState): void {
  const { cam, camX, camZ, world, art, player, watcher, time, reach } = s;
  const { w, h } = cam;
  const frame = s.reducedMotion ? 0 : s.boilFrame;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);

  // Pool of light on the ground
  const c0 = project(cam, player.x, 0, player.z);
  const cxProj = project(cam, player.x + reach, 0, player.z);
  const czProj = project(cam, player.x, 0, player.z + reach);
  if (c0 && cxProj && czProj) {
    const rx = Math.max(1, Math.abs(cxProj.x - c0.x));
    const ry = Math.max(4, Math.abs(czProj.y - c0.y));
    ctx.save();
    ctx.translate(c0.x, c0.y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(242,242,238,0.12)');
    g.addColorStop(0.6, 'rgba(242,242,238,0.03)');
    g.addColorStop(1, 'rgba(8,8,8,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const chunks = chunksAround(world, camX, camZ + VIEW_QUERY_AHEAD, VIEW_QUERY_RADIUS);

  // Ground grass ticks, visible only inside the torch light
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.3;
  for (const chunk of chunks) {
    for (const m of chunk.marks) {
      const lit = lightAt(m.x, m.z, player, reach);
      if (lit < 0.02) continue;
      const p = project(cam, m.x, 0, m.z);
      if (!p) continue;
      const j = ((frame + m.k * 3) % 3) - 1;
      ctx.globalAlpha = lit * 0.8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + j - 2, p.y - m.s * p.s);
      ctx.moveTo(p.x + 3, p.y);
      ctx.lineTo(p.x + 4 + j, p.y - m.s * p.s * 0.8);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Depth-sorted trees, bushes, and player
  const items: DrawItem[] = [];
  const pp = c0;
  for (const chunk of chunks) {
    for (const tr of chunk.trees) {
      const p = project(cam, tr.x, 0, tr.z);
      const treeArt = art.trees[tr.type];
      if (p && treeArt) {
        items.push({
          kind: 'sprite',
          p,
          x: tr.x,
          z: tr.z,
          phase: tr.phase,
          frames: treeArt.frames,
        });
      }
    }
    for (const b of chunk.bushes) {
      const p = project(cam, b.x, 0, b.z);
      const bushArt = art.bushes[b.type];
      if (p && bushArt) {
        items.push({ kind: 'sprite', p, x: b.x, z: b.z, phase: b.phase, frames: bushArt.frames });
      }
    }
  }
  if (pp) items.push({ kind: 'player', p: pp });
  items.sort((a, b) => b.p.zc - a.p.zc);

  let torch: { x: number; y: number } | null = null;
  for (const item of items) {
    if (item.kind === 'player') {
      torch = drawWanderer(ctx, item.p, player, time, frame, s.reducedMotion);
      continue;
    }
    const p = item.p;
    const frameIndex = s.reducedMotion ? 0 : (frame + item.phase) % BOIL_FRAMES;
    const fr = item.frames[frameIndex];
    const hpx = spriteHeight(cam, p, fr.hU);
    const wpx = fr.wU * p.s;
    const x0 = p.x - wpx * fr.ax;
    const y0 = p.y - hpx;
    if (x0 > w || x0 + wpx < 0 || y0 > h || p.y < 0) continue;

    if (pp && p.zc < pp.zc - FG_CUTOFF) {
      // Black stage cut-out: dissolves as it slides past the camera, never hides the wanderer.
      let a = Math.min(1, Math.max(0, (p.zc - 0.8) / (2.5 - 0.8)));
      const hidesWanderer =
        x0 < pp.x + 0.5 * pp.s &&
        x0 + wpx > pp.x - 0.5 * pp.s &&
        y0 < pp.y &&
        y0 + hpx > pp.y - 1.45 * pp.s;
      if (hidesWanderer) a *= 0.35;
      if (a > 0.01) {
        ctx.globalAlpha = a;
        ctx.drawImage(shadowOf(fr, BG), x0, y0, wpx, hpx);
        ctx.globalAlpha = 1;
      }
      continue;
    }
    ctx.drawImage(fr.fill, x0, y0, wpx, hpx);

    const lit = lightAt(item.x, item.z, player, reach);
    const alpha = 0.05 + lit * 0.95;
    if (alpha > 0.02) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(fr.line, x0, y0, wpx, hpx);
      ctx.globalAlpha = 1;
    }
  }

  // Rising dust motes in the torch light (disabled for reduced motion)
  if (!s.reducedMotion) {
    ctx.fillStyle = INK;
    for (let i = 0; i < DUST_MOTES.length; i++) {
      const d = DUST_MOTES[i];
      const travel = d.y0 + time * 0.12 * (0.5 + d.v);
      const cycle = Math.floor(travel / 2.4);
      const y = 0.2 + (travel - cycle * 2.4);
      const rng = mulberry32(hash2(i + 1, cycle));
      const dx = (rng() - 0.5) * 6 + Math.sin(time * 0.7 + d.v * 9) * 0.14;
      const dz = (rng() - 0.5) * 6;
      const lit = lightAt(player.x + dx, player.z + dz, player, reach);
      if (lit < 0.05) continue;
      const p = project(cam, player.x + dx, y, player.z + dz);
      if (!p) continue;
      ctx.globalAlpha = lit * 0.6;
      ctx.fillRect(p.x, p.y, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
  }

  // Fog blobs under the darkness layer, bounded to each blob's box (centre ± radius)
  const maxDim = Math.max(w, h);
  for (const f of FOG_BLOBS) {
    const fx = s.reducedMotion ? f.x0 : ((f.x0 + 0.4 + f.v * time) % 1.8) - 0.4;
    const cx = fx * w;
    const cy = f.y * h;
    const r = f.r * maxDim;
    const x0 = Math.max(0, cx - r);
    const y0 = Math.max(0, cy - r);
    const x1 = Math.min(w, cx + r);
    const y1 = Math.min(h, cy + r);
    if (x1 <= x0 || y1 <= y0) continue;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(119,119,119,${f.a})`);
    g.addColorStop(1, 'rgba(119,119,119,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  // Darkness closing in around the torch
  if (torch) {
    const rad = (cxProj && c0 ? Math.abs(cxProj.x - c0.x) : 300) * 1.25;
    const g = ctx.createRadialGradient(torch.x, torch.y, rad * 0.15, torch.x, torch.y, rad);
    g.addColorStop(0, 'rgba(8,8,8,0)');
    g.addColorStop(0.55, 'rgba(8,8,8,0.35)');
    g.addColorStop(1, 'rgba(8,8,8,0.93)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Eyes glow through the darkness — drawn once per frame after the dark layer
  drawEyes(ctx, cam, watcher);
}
