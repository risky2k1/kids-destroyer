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

const FACE = '#080808';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function fillPolygon(ctx: CanvasRenderingContext2D, pts: readonly Point[]): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

/** Catmull-Rom through `ctrl`, `samples` points per segment. Closed curves end where they start. */
export function curve(ctrl: readonly Point[], samples: number, closed: boolean): Point[] {
  const n = ctrl.length;
  const at = (i: number) => ctrl[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  const out: Point[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < samples; k++) {
      const t = k / samples,
        t2 = t * t,
        t3 = t2 * t;
      const c = (a: number, b: number, d: number, e: number) =>
        0.5 *
        (2 * b + (-a + d) * t + (2 * a - 5 * b + 4 * d - e) * t2 + (-a + 3 * b - 3 * d + e) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(closed ? out[0] : ctrl[n - 1]);
  return out;
}

// Outlines in world units: u forward (mirrored by `face`), v up from the feet.
const CLOAK: Point[] = [
  [-0.13, 0.85],
  [-0.24, 0.55],
  [-0.36, 0.22],
  [-0.24, 0.27],
  [-0.12, 0.2],
  [0, 0.26],
  [0.12, 0.2],
  [0.3, 0.22],
  [0.22, 0.52],
  [0.13, 0.85],
];
const HOOD: Point[] = [
  [-0.16, 0.9],
  [-0.21, 1.08],
  [-0.33, 1.28],
  [-0.1, 1.18],
  [0.08, 1.19],
  [0.21, 1.05],
  [0.17, 0.88],
  [0, 0.83],
];
const ARM: Point[] = [
  [0.12, 0.78],
  [0.3, 0.72],
  [0.38, 0.9],
];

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
  const jit = clamp(s * 0.015, 0.6, 1.8);
  const lw = clamp(s * 0.022, 1.4, 2.4);
  const idleBob = reducedMotion ? 0 : Math.sin(time * 2) * 0.01;
  const bob = player.moving ? Math.abs(Math.sin(player.walk)) * 0.04 : idleBob;
  const f = player.face;
  const X = (u: number) => p.x + u * s * f;
  const Y = (v: number) => p.y - (v + bob) * s;
  const toScreen = (pts: readonly Point[]): Point[] => pts.map(([u, v]) => [X(u), Y(v)]);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;

  // Short stubby legs under the hem
  const step = player.moving ? Math.sin(player.walk) * 0.09 : 0;
  for (const [u, d] of [
    [-0.08, step],
    [0.08, -step],
  ] as const) {
    scribble(
      ctx,
      [
        [X(u), Y(0.22)],
        [X(u + d), p.y],
      ],
      rng,
      jit,
      lw * 1.3,
      1,
      false,
    );
  }

  // Cloak, then hood: a fixed filled shape, only the ink outline wobbles
  for (const shape of [CLOAK, HOOD]) {
    const pts = toScreen(curve(shape, 5, true));
    ctx.fillStyle = FILL;
    fillPolygon(ctx, pts);
    scribble(ctx, pts, rng, jit, lw, 2, false);
  }

  // Dark face opening with two pin-prick eyes
  ctx.fillStyle = FACE;
  ctx.beginPath();
  ctx.ellipse(X(0.08), Y(0.99), 0.09 * s, 0.07 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  const eye = Math.max(1.2, s * 0.012);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(X(0.05), Y(1.0), eye, 0, Math.PI * 2);
  ctx.arc(X(0.11), Y(1.0), eye * 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Arm and torch stick
  scribble(ctx, toScreen(curve(ARM, 4, false)), rng, jit, lw, 1, false);
  scribble(
    ctx,
    [
      [X(0.37), Y(0.84)],
      [X(0.43), Y(1.12)],
    ],
    rng,
    jit * 0.6,
    lw * 1.2,
    1,
    false,
  );

  // Teardrop flame
  const fh = 0.22 + (reducedMotion ? 0 : 0.05 * Math.sin(time * 9));
  const flame = toScreen(
    curve(
      [
        [0.43, 1.09],
        [0.48, 1.14],
        [0.44, 1.12 + fh],
        [0.38, 1.14],
      ],
      4,
      true,
    ),
  );
  scribble(ctx, flame, rng, jit, lw * 0.8, 2, false);
  ctx.restore();

  return { x: X(0.43), y: Y(1.12 + fh / 2) };
}
