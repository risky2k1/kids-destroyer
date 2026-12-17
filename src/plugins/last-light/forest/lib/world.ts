import { hash2, mulberry32 } from './random';

export const CHUNK = 6;
export const EDGE = 0.45;
export const START_CLEAR = 2.5;
export const TREE_GAP = 2;

export type Tree = {
  x: number;
  z: number;
  type: number;
  r: number;
  phase: number;
};

export type Bush = {
  x: number;
  z: number;
  type: number;
  phase: number;
};

export type Mark = {
  x: number;
  z: number;
  s: number;
  k: number;
};

export type Chunk = {
  trees: Tree[];
  bushes: Bush[];
  marks: Mark[];
};

export type World = {
  chunks: Map<string, Chunk>;
  treeRadii: readonly number[];
  bushTypes: number;
};

export function makeChunk(
  cx: number,
  cz: number,
  treeRadii: readonly number[],
  bushTypes: number,
): Chunk {
  const rng = mulberry32(hash2(cx, cz));
  const trees: Tree[] = [];
  const bushes: Bush[] = [];
  const marks: Mark[] = [];

  const nt = 2 + Math.floor(rng() * 3);
  const span = CHUNK - 2 * EDGE;
  for (let i = 0; i < nt; i++) {
    const x = cx * CHUNK + EDGE + rng() * span;
    const z = cz * CHUNK + EDGE + rng() * span;
    if (Math.hypot(x, z) < START_CLEAR) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < TREE_GAP)) continue;
    if (treeRadii.length === 0) continue;
    const type = Math.floor(rng() * treeRadii.length);
    trees.push({
      x,
      z,
      type,
      r: treeRadii[type] + 0.15,
      phase: Math.floor(rng() * 3),
    });
  }

  for (let i = 0; i < 2; i++) {
    bushes.push({
      x: cx * CHUNK + rng() * CHUNK,
      z: cz * CHUNK + rng() * CHUNK,
      type: bushTypes > 0 ? Math.floor(rng() * bushTypes) : 0,
      phase: Math.floor(rng() * 3),
    });
  }

  for (let i = 0; i < 28; i++) {
    marks.push({
      x: cx * CHUNK + rng() * CHUNK,
      z: cz * CHUNK + rng() * CHUNK,
      s: 0.08 + rng() * 0.14,
      k: rng(),
    });
  }

  return { trees, bushes, marks };
}

export function chunksAround(
  world: World,
  x: number,
  z: number,
  radius: number,
): Chunk[] {
  const out: Chunk[] = [];
  const minX = Math.floor((x - radius) / CHUNK);
  const maxX = Math.floor((x + radius) / CHUNK);
  const minZ = Math.floor((z - radius) / CHUNK);
  const maxZ = Math.floor((z + radius) / CHUNK);

  for (let cx = minX; cx <= maxX; cx++) {
    for (let cz = minZ; cz <= maxZ; cz++) {
      const key = `${cx},${cz}`;
      let c = world.chunks.get(key);
      if (!c) {
        c = makeChunk(cx, cz, world.treeRadii, world.bushTypes);
        world.chunks.set(key, c);
      }
      out.push(c);
    }
  }
  return out;
}

export function pruneChunks(
  world: World,
  x: number,
  z: number,
  keepRadius: number,
): void {
  for (const key of world.chunks.keys()) {
    const sep = key.indexOf(',');
    const cx = Number(key.slice(0, sep));
    const cz = Number(key.slice(sep + 1));
    const centerX = (cx + 0.5) * CHUNK;
    const centerZ = (cz + 0.5) * CHUNK;
    if (Math.hypot(centerX - x, centerZ - z) > keepRadius) {
      world.chunks.delete(key);
    }
  }
}

export function resolveCollision(
  world: World,
  x: number,
  z: number,
  bodyR: number,
): { x: number; z: number } {
  let nx = x;
  let nz = z;
  const searchRadius = 2 + bodyR;

  for (let pass = 0; pass < 3; pass++) {
    for (const c of chunksAround(world, nx, nz, searchRadius)) {
      for (const t of c.trees) {
        const dx = nx - t.x;
        const dz = nz - t.z;
        const min = t.r + bodyR;
        const d = Math.hypot(dx, dz);
        if (d < min) {
          if (d === 0) {
            nx = t.x + min;
            nz = t.z;
          } else {
            nx = t.x + (dx / d) * min;
            nz = t.z + (dz / d) * min;
          }
        }
      }
    }
  }

  return { x: nx, z: nz };
}
