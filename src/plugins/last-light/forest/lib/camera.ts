export type CameraView = {
  elev: number;
  fov: number;
  dist: number;
};

export const VIEW: CameraView = { elev: 13, fov: 50, dist: 8.5 };

export type Camera = {
  px: number;
  py: number;
  pz: number;
  uy: number;
  uz: number;
  fy: number;
  fz: number;
  k: number;
  w: number;
  h: number;
  cosElev: number;
};

export type Projected = {
  x: number;
  y: number;
  zc: number;
  s: number;
};

const TARGET_Y = 0.8;
const NEAR_Z = 0.4;
const PORTRAIT_MIN_WIDTH = 7;

export function makeCamera(
  targetX: number,
  targetZ: number,
  view: CameraView,
  w: number,
  h: number,
): Camera {
  const e = (view.elev * Math.PI) / 180;
  const se = Math.sin(e);
  const ce = Math.cos(e);
  const k = h / 2 / Math.tan(((view.fov / 2) * Math.PI) / 180);

  return {
    px: targetX,
    py: TARGET_Y + view.dist * se,
    pz: targetZ - view.dist * ce,
    uy: ce,
    uz: se,
    fy: -se,
    fz: ce,
    k,
    w,
    h,
    cosElev: ce,
  };
}

export function project(
  cam: Camera,
  x: number,
  y: number,
  z: number,
): Projected | null {
  const dx = x - cam.px;
  const dy = y - cam.py;
  const dz = z - cam.pz;
  const zc = dy * cam.fy + dz * cam.fz;
  if (zc < NEAR_Z) return null;
  const yc = dy * cam.uy + dz * cam.uz;
  const s = cam.k / zc;
  return {
    x: cam.w / 2 + dx * s,
    y: cam.h / 2 - yc * s,
    zc,
    s,
  };
}

export function spriteHeight(
  cam: Camera,
  base: Projected,
  heightUnits: number,
): number {
  return heightUnits * base.s * cam.cosElev;
}

export function portraitView(w: number, h: number): CameraView {
  if (w >= h || w <= 0 || h <= 0) return VIEW;
  const halfTan = Math.tan(((VIEW.fov / 2) * Math.PI) / 180);
  const minDist = (PORTRAIT_MIN_WIDTH * h) / (2 * w * halfTan);
  if (minDist <= VIEW.dist) return VIEW;
  return { ...VIEW, dist: minDist };
}
