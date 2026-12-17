'use client';

import { useEffect, useRef, useState } from 'react';
import { makeCamera, portraitView, project } from '../lib/camera';
import { type PlayerState, drawFrame } from '../lib/draw';
import {
  MOVE_CODES,
  directionFromCodes,
  directionFromPointer,
} from '../lib/input';
import { mulberry32 } from '../lib/random';
import { BOIL_FRAMES, buildArt, releaseArt } from '../lib/sketch';
import { type Spot, createWatcher, stepWatcher } from '../lib/watcher';
import {
  type World,
  chunksAround,
  pruneChunks,
  resolveCollision,
} from '../lib/world';

const PLAYER_SPEED = 1.7;
const PLAYER_BODY_R = 0.25;
const BASE_TORCH_REACH = 4.2;
const PRUNE_RADIUS = 40;
const SPOT_SCREEN_MARGIN = 40;
const RESIZE_REBUILD_RATIO = 0.25;
const WATCHER_SEED = 1337;

export default function ForestCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = Math.max(1, window.innerWidth);
    let h = Math.max(1, window.innerHeight);
    let view = portraitView(w, h);

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      view = portraitView(w, h);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    let camX = 0;
    let camZ = 0;
    const initialCam = makeCamera(camX, camZ, view, w, h);
    let artPpu = (initialCam.k / view.dist) * dpr;
    let art = buildArt(artPpu);

    const world: World = {
      chunks: new Map(),
      treeRadii: art.trees.map((t) => t.radius),
      bushTypes: art.bushes.length,
    };

    const player: PlayerState = {
      x: 0,
      z: 0,
      face: 1,
      walk: 0,
      moving: false,
    };

    const watcherRng = mulberry32(WATCHER_SEED);
    let watcher = createWatcher(watcherRng);

    const pressed = new Set<string>();
    let pointer: { id: number; x: number; y: number } | null = null;
    let hasMoved = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (MOVE_CODES.has(e.code)) {
        e.preventDefault();
      }
      pressed.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressed.delete(e.code);
    };

    const onBlur = () => {
      pressed.clear();
      pointer = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (pointer !== null) return;
      const rect = canvas.getBoundingClientRect();
      pointer = {
        id: e.pointerId,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointer events.
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (pointer === null || e.pointerId !== pointer.id) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (pointer !== null && e.pointerId === pointer.id) {
        pointer = null;
      }
    };

    const onResize = () => {
      resizeCanvas();
      const nextCam = makeCamera(camX, camZ, view, w, h);
      const nextPpu = (nextCam.k / view.dist) * dpr;
      if (Math.abs(nextPpu - artPpu) / artPpu > RESIZE_REBUILD_RATIO) {
        const previousArt = art;
        art = buildArt(nextPpu);
        artPpu = nextPpu;
        releaseArt(previousArt);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerEnd);
    canvas.addEventListener('pointercancel', onPointerEnd);
    canvas.addEventListener('lostpointercapture', onPointerEnd);

    let last = performance.now();
    let time = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
      last = now;
      time += dt;

      let cam = makeCamera(camX, camZ, view, w, h);

      let dir = directionFromCodes(pressed);
      if (dir.x === 0 && dir.z === 0 && pointer !== null) {
        const p = project(cam, player.x, 0.6, player.z);
        if (p) dir = directionFromPointer(p, pointer);
      }

      const moving = dir.x !== 0 || dir.z !== 0;
      player.moving = moving;
      if (moving) {
        const step = PLAYER_SPEED * dt;
        const resolved = resolveCollision(
          world,
          player.x + dir.x * step,
          player.z + dir.z * step,
          PLAYER_BODY_R,
        );
        player.x = resolved.x;
        player.z = resolved.z;
        if (Math.abs(dir.x) > 0.1) player.face = dir.x > 0 ? 1 : -1;
        player.walk += dt * 7;
        if (!hasMoved) {
          hasMoved = true;
          setMoved(true);
        }
      }

      if (reducedMotion) {
        camX = player.x;
        camZ = player.z;
      } else {
        const fk = 1 - Math.exp(-2.2 * dt);
        camX += (player.x - camX) * fk;
        camZ += (player.z - camZ) * fk;
      }

      cam = makeCamera(camX, camZ, view, w, h);
      pruneChunks(world, camX, camZ, PRUNE_RADIUS);

      const boilFrame = reducedMotion
        ? 0
        : Math.floor(time * 6) % BOIL_FRAMES;
      const reach = reducedMotion
        ? BASE_TORCH_REACH
        : BASE_TORCH_REACH +
          Math.sin(time * 7.3) * 0.18 +
          Math.sin(time * 13.1) * 0.1;

      const spots: Spot[] = [];
      for (const chunk of chunksAround(world, player.x, player.z, reach * 2)) {
        for (const tr of chunk.trees) {
          const p = project(cam, tr.x, 1.5, tr.z);
          const onScreen =
            p !== null &&
            p.x >= SPOT_SCREEN_MARGIN &&
            p.x <= w - SPOT_SCREEN_MARGIN &&
            p.y >= SPOT_SCREEN_MARGIN &&
            p.y <= h - SPOT_SCREEN_MARGIN;
          spots.push({ x: tr.x, z: tr.z, r: tr.r, onScreen });
        }
      }
      watcher = stepWatcher(watcher, dt, player, reach, spots, watcherRng);

      drawFrame(ctx, {
        cam,
        camX,
        camZ,
        world,
        art,
        player,
        watcher,
        time,
        boilFrame,
        reach,
        reducedMotion,
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      canvas.removeEventListener('lostpointercapture', onPointerEnd);
      releaseArt(art);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ touchAction: 'none' }}
        role="img"
        aria-label="Một nhân vật nhỏ cầm đuốc đi trong khu rừng tối vẽ tay"
      />
      <p
        className={`pointer-events-none fixed inset-x-0 bottom-3 z-10 px-4 text-center text-[13px] leading-snug text-[#666] transition-opacity duration-700 ${
          moved ? 'opacity-0' : 'opacity-100'
        }`}
      >
        WASD / mũi tên để đi · hoặc giữ chuột / ngón tay về hướng muốn đi
      </p>
    </>
  );
}
