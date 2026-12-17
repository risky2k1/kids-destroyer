import { describe, expect, it } from 'vitest';
import {
  MOVE_CODES,
  directionFromCodes,
  directionFromPointer,
} from './input';

describe('input', () => {
  it('exposes the 8 physical movement codes', () => {
    expect(MOVE_CODES.size).toBe(8);
    for (const code of [
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowLeft',
      'ArrowDown',
      'ArrowRight',
    ]) {
      expect(MOVE_CODES.has(code)).toBe(true);
    }
  });

  it('reads physical keys, so Telex/VNI does not matter', () => {
    expect(directionFromCodes(new Set(['KeyW']))).toEqual({ x: 0, z: 1 });
    expect(directionFromCodes(new Set(['KeyS']))).toEqual({ x: 0, z: -1 });
    expect(directionFromCodes(new Set(['KeyA']))).toEqual({ x: -1, z: 0 });
    expect(directionFromCodes(new Set(['KeyD']))).toEqual({ x: 1, z: 0 });
  });

  it('normalises diagonals', () => {
    const d = directionFromCodes(new Set(['KeyD', 'ArrowUp']));
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1);
    expect(d.x).toBeGreaterThan(0);
    expect(d.z).toBeGreaterThan(0);
  });

  it('opposite keys cancel', () => {
    expect(directionFromCodes(new Set(['KeyA', 'KeyD']))).toEqual({
      x: 0,
      z: 0,
    });
    expect(directionFromCodes(new Set(['KeyW', 'ArrowDown']))).toEqual({
      x: 0,
      z: 0,
    });
  });

  it('pointer above the player walks forward; inside the dead zone it stands', () => {
    expect(directionFromPointer({ x: 100, y: 100 }, { x: 100, y: 0 })).toEqual({
      x: 0,
      z: 1,
    });
    expect(
      directionFromPointer({ x: 100, y: 100 }, { x: 110, y: 105 }),
    ).toEqual({ x: 0, z: 0 });
  });
});
