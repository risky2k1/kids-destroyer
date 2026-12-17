import { type Projected } from './camera';
import { mulberry32 } from './random';
import { FILL, INK, type Point, scribble } from './sketch';

export type PlayerState = {
  x: number;
  z: number;
  face: 1 | -1;
  walk: number;
  moving: boolean;
};

function fillPolygon(ctx: CanvasRenderingContext2D, pts: readonly Point[]): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawWanderer(
  ctx: CanvasRenderingContext2D,
  p: Projected,
  player: PlayerState,
  time: number,
  frame: number,
  reducedMotion: boolean,
): { x: number; y: number } {
  const s = p.s;
  const rng = mulberry32(frame * 13 + 5);
  const idleBob = reducedMotion ? 0 : Math.sin(time * 2) * 0.01;
  const bob = player.moving ? Math.abs(Math.sin(player.walk)) * 0.05 : idleBob;
  const f = player.face;
  const X = (u: number) => p.x + u * s * f;
  const Y = (v: number) => p.y - (v + bob) * s;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;

  // Stepping legs
  const step = player.moving ? Math.sin(player.walk) * 0.12 : 0;
  scribble(ctx, [[X(-0.08), Y(0.25)], [X(-0.08 + step), p.y]], rng, 1.5, 2.2, 1);
  scribble(ctx, [[X(0.08), Y(0.25)], [X(0.08 - step), p.y]], rng, 1.5, 2.2, 1);

  // Cloak: wide-hemmed bell silhouette
  const cloak: Point[] = [
    [X(-0.12), Y(0.95)],
    [X(-0.3), Y(0.5)],
    [X(-0.42), Y(0.24)],
    [X(-0.2), Y(0.28)],
    [X(0), Y(0.22)],
    [X(0.22), Y(0.27)],
    [X(0.38), Y(0.25)],
    [X(0.28), Y(0.55)],
    [X(0.12), Y(0.95)],
  ];
  ctx.fillStyle = FILL;
  fillPolygon(ctx, cloak);
  scribble(ctx, cloak, rng, 2, 2.2, 2);

  // Pointed hood bent backwards
  const hood: Point[] = [
    [X(-0.14), Y(0.92)],
    [X(-0.2), Y(1.12)],
    [X(-0.42), Y(1.38)],
    [X(-0.02), Y(1.2)],
    [X(0.16), Y(1.05)],
    [X(0.12), Y(0.92)],
  ];
  ctx.fillStyle = FILL;
  fillPolygon(ctx, hood);
  scribble(ctx, hood, rng, 2, 2, 2);

  // Two pin-prick eyes under the hood
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(X(0.03), Y(1.02), 1.6, 0, Math.PI * 2);
  ctx.arc(X(0.1), Y(1.03), 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Arm and torch
  const sway = reducedMotion ? 0 : Math.sin(time * 3) * 0.02;
  const tx = X(0.42);
  const ty = Y(1.05 + sway);
  scribble(ctx, [[X(0.15), Y(0.75)], [X(0.32), Y(0.7)], [tx, ty]], rng, 1.5, 2, 1);
  scribble(ctx, [[X(0.36), Y(0.6)], [tx, ty]], rng, 1, 2.6, 1);

  // Nervous flame strokes
  ctx.strokeStyle = INK;
  for (let i = 0; i < 3; i++) {
    const fh = 0.16 + rng() * 0.1;
    scribble(
      ctx,
      [
        [tx - 3 + i * 3, ty],
        [tx + (rng() - 0.5) * 8, ty - fh * s * 0.6],
        [tx + (rng() - 0.5) * 4, ty - fh * s],
      ],
      rng,
      2,
      1.6,
      1,
    );
  }
  ctx.restore();

  return { x: tx, y: ty - 0.1 * s };
}
