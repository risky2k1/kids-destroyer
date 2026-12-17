export const MOVE_CODES: ReadonlySet<string> = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowDown',
  'ArrowRight',
]);

export function directionFromCodes(codes: ReadonlySet<string>): {
  x: number;
  z: number;
} {
  let mx = 0;
  let mz = 0;
  if (codes.has('KeyA') || codes.has('ArrowLeft')) mx -= 1;
  if (codes.has('KeyD') || codes.has('ArrowRight')) mx += 1;
  if (codes.has('KeyW') || codes.has('ArrowUp')) mz += 1;
  if (codes.has('KeyS') || codes.has('ArrowDown')) mz -= 1;

  const len = Math.hypot(mx, mz);
  if (len === 0) return { x: 0, z: 0 };
  return { x: mx / len, z: mz / len };
}

export function directionFromPointer(
  player: { x: number; y: number },
  pointer: { x: number; y: number },
  deadZone = 18,
): { x: number; z: number } {
  const dx = pointer.x - player.x;
  const dz = player.y - pointer.y;
  const len = Math.hypot(dx, dz);
  if (len <= deadZone || len === 0) return { x: 0, z: 0 };
  return {
    x: dx === 0 ? 0 : dx / len,
    z: dz === 0 ? 0 : dz / len,
  };
}
