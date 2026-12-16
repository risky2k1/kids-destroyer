'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { LANGUAGE_DATA, hasWebGL, prefersReducedMotion } from '@/plugins/love-letter/shared';
import { Button } from '@/themes/neobrutal/ui/button';
import { generateTreeParticles } from '../lib/particles';
import {
  createTimeline,
  stepTimeline,
  triggerReplay,
  type TreeTimelineState,
} from '../lib/timeline';
import { TREE_GEOM } from '../lib/tree';
import { TreeParticles } from './TreeParticles';

interface DevQuery {
  t: number | null;
  zoomStar: boolean;
}

function readDevQuery(): DevQuery {
  if (process.env.NODE_ENV === 'production' || typeof window === 'undefined') {
    return { t: null, zoomStar: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawT = params.get('t');
  const parsedT = rawT === null ? null : Number(rawT);
  const t = parsedT !== null && Number.isFinite(parsedT) ? Math.max(0, parsedT) : null;
  const zoomStar = params.get('zoom') === 'star';
  return { t, zoomStar };
}

interface TimelineDriverProps {
  frozenT: number | null;
  timelineRef: React.RefObject<TreeTimelineState>;
}

function TimelineDriver({ frozenT, timelineRef }: TimelineDriverProps) {
  useFrame((_, delta) => {
    if (frozenT !== null) return;
    timelineRef.current = stepTimeline(timelineRef.current, Math.min(delta, 0.1));
  });
  return null;
}

function ResponsiveCamera({ zoomStar }: { zoomStar: boolean }) {
  const { camera, size } = useThree();

  useEffect(() => {
    if (zoomStar) {
      camera.position.set(0, TREE_GEOM.STAR_CENTER_Y, 2.75);
      camera.lookAt(0, TREE_GEOM.STAR_CENTER_Y, 0);
      return;
    }
    const aspect = size.width / Math.max(size.height, 1);
    const baseDist = aspect < 0.75 ? 27.5 : 19.5;
    // Slight ~7 deg upward gaze so the tree feels tall and clouds stay inside frame
    const elev = (-7 * Math.PI) / 180;
    const targetY = 1.2;
    const y = targetY + Math.sin(elev) * baseDist;
    const z = Math.cos(elev) * baseDist;
    camera.position.set(0, y, z);
    camera.lookAt(0, targetY, 0);
  }, [camera, size.width, size.height, zoomStar]);

  return null;
}

function WebGLFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#04070d] p-6 text-center text-white/90">
      <p className="max-w-sm text-base">
        Trình duyệt này không hỗ trợ WebGL nên không hiện được cây thông Noel.
      </p>
    </div>
  );
}

export default function XmasTreeCanvas() {
  const webglSupported = useMemo(() => hasWebGL(), []);
  const devQuery = useMemo(() => readDevQuery(), []);
  const reducedMotion = useMemo(() => devQuery.t === null && prefersReducedMotion(), [devQuery.t]);
  const particles = useMemo(() => generateTreeParticles(LANGUAGE_DATA, 1), []);

  const initialTimeline = useMemo<TreeTimelineState>(() => {
    if (devQuery.t !== null) {
      return {
        phase: 'static',
        elapsed: devQuery.t,
        idleTime: devQuery.t,
        replayFade: 1,
        replaySnowStart: 1,
        replayProgress: 0,
      };
    }
    return createTimeline({ reducedMotion });
  }, [devQuery.t, reducedMotion]);

  const timelineRef = useRef<TreeTimelineState>(initialTimeline);

  if (!webglSupported) {
    return <WebGLFallback />;
  }

  const handleReplay = () => {
    timelineRef.current = triggerReplay(timelineRef.current);
  };

  const target: [number, number, number] = devQuery.zoomStar
    ? [0, TREE_GEOM.STAR_CENTER_Y, 0]
    : [0, 1.2, 0];

  return (
    <div className="relative h-full w-full bg-[#04070d]">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 45, near: 0.1, far: 140, position: [0, -1.2, 19.35] }}
        fallback={<WebGLFallback />}
      >
        <color attach="background" args={['#04070d']} />
        <ResponsiveCamera zoomStar={devQuery.zoomStar} />
        <TimelineDriver frozenT={devQuery.t} timelineRef={timelineRef} />
        <TreeParticles
          particles={particles}
          timelineRef={timelineRef}
          reducedMotion={reducedMotion}
        />
        <OrbitControls
          target={target}
          enableDamping
          enablePan
          zoomToCursor
          minDistance={0.9}
          maxDistance={46}
        />
      </Canvas>

      {!reducedMotion && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex items-center justify-center">
          <Button
            type="button"
            variant="neutral"
            size="lg"
            onClick={handleReplay}
            className="pointer-events-auto h-11 min-w-28 px-6 text-base sm:h-11 sm:px-6"
          >
            Xem lại
          </Button>
        </div>
      )}
    </div>
  );
}
