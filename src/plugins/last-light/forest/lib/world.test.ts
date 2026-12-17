import { describe, expect, it } from 'vitest';
import {
  CHUNK,
  EDGE,
  START_CLEAR,
  TREE_GAP,
  chunksAround,
  makeChunk,
  pruneChunks,
  resolveCollision,
  type World,
} from './world';

const R = [0.4, 0.4, 0.5, 0.35, 0.45, 0.4, 0.5, 0.3] as const;
const makeWorld = (): World => ({
  chunks: new Map(),
  treeRadii: R,
  bushTypes: 6,
});

describe('world', () => {
  it('same chunk, same trees', () => {
    expect(makeChunk(2, -3, R, 6)).toEqual(makeChunk(2, -3, R, 6));
  });

  it('keeps the start clear', () => {
    for (const [cx, cz] of [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
    ]) {
      for (const t of makeChunk(cx, cz, R, 6).trees) {
        expect(Math.hypot(t.x, t.z)).toBeGreaterThanOrEqual(START_CLEAR);
      }
    }
  });

  it('keeps trees off the chunk edge and spaced apart', () => {
    for (let cx = -5; cx < 5; cx++) {
      for (let cz = -5; cz < 5; cz++) {
        const chunk = makeChunk(cx, cz, R, 6);
        expect(chunk.bushes).toHaveLength(2);
        expect(chunk.marks).toHaveLength(28);
        for (let i = 0; i < chunk.trees.length; i++) {
          const t = chunk.trees[i];
          expect(t.x - cx * CHUNK).toBeGreaterThanOrEqual(EDGE);
          expect((cx + 1) * CHUNK - t.x).toBeGreaterThanOrEqual(EDGE);
          expect(t.z - cz * CHUNK).toBeGreaterThanOrEqual(EDGE);
          expect((cz + 1) * CHUNK - t.z).toBeGreaterThanOrEqual(EDGE);
          for (let j = i + 1; j < chunk.trees.length; j++) {
            const o = chunk.trees[j];
            expect(Math.hypot(t.x - o.x, t.z - o.z)).toBeGreaterThanOrEqual(
              TREE_GAP,
            );
          }
        }
      }
    }
  });

  it('pushes the player out of a trunk, even from its exact centre', () => {
    const w = makeWorld();
    const trees = chunksAround(w, 20, 20, 1).flatMap((c) => c.trees);
    expect(trees.length).toBeGreaterThan(0);
    const t = trees[0];
    const p = resolveCollision(w, t.x, t.z, 0.25);
    expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThanOrEqual(
      t.r + 0.25 - 1e-6,
    );
    expect(p.x).toBeGreaterThan(t.x);
  });

  it('drops far chunks and regenerates them identically', () => {
    const w = makeWorld();
    const before = chunksAround(w, 0, 0, 10);
    chunksAround(w, 500, 500, 10);
    pruneChunks(w, 500, 500, 30);
    expect([...w.chunks.keys()].every((k) => !k.startsWith('0,'))).toBe(true);
    expect(chunksAround(w, 0, 0, 10)).toEqual(before);
  });
});
