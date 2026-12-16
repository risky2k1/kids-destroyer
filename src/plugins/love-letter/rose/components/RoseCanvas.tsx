'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/themes/neobrutal/ui/button';
import rawData from '../data/LanguageData.json';
import {
  createTimeline,
  stepTimeline,
  toggleBloom,
  triggerReplay,
  type TimelineState,
} from '../lib/bloom';
import { PARTICLE_COUNT, generateParticles, type LanguageEntry } from '../lib/particles';
import { WordParticles } from './WordParticles';

const LANGUAGE_DATA: LanguageEntry[] = rawData;

interface DevFrozenQuery {
  form: number;
  open: number;
}

function readDevFrozenQuery(): DevFrozenQuery | null {
  // Dev-only query (?form=0..1&open=0..1) to freeze formation/bloom for headless screenshots.
  if (process.env.NODE_ENV === 'production' || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const rawForm = params.get('form');
  const rawOpen = params.get('open');
  if (rawForm === null && rawOpen === null) return null;

  const parsedForm = rawForm === null ? 1 : Number(rawForm);
  const parsedOpen = rawOpen === null ? 0 : Number(rawOpen);
  if (!Number.isFinite(parsedForm) || !Number.isFinite(parsedOpen)) return null;

  return {
    form: Math.max(0, Math.min(1, parsedForm)),
    open: Math.max(0, Math.min(1, parsedOpen)),
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface TimelineDriverProps {
  frozen: DevFrozenQuery | null;
  timelineRef: React.RefObject<TimelineState>;
  formRef: React.RefObject<number>;
  openRef: React.RefObject<number>;
  lastUiWantOpenRef: React.RefObject<0 | 1>;
  onWantOpenChange: (wantOpen: 0 | 1) => void;
}

function TimelineDriver({
  frozen,
  timelineRef,
  formRef,
  openRef,
  lastUiWantOpenRef,
  onWantOpenChange,
}: TimelineDriverProps) {
  useFrame((_, delta) => {
    if (frozen !== null) {
      formRef.current = frozen.form;
      openRef.current = frozen.open;
      return;
    }
    const next = stepTimeline(timelineRef.current, Math.min(delta, 0.1));
    timelineRef.current = next;
    formRef.current = next.form;
    openRef.current = next.open;
    if (next.wantOpen !== lastUiWantOpenRef.current) {
      lastUiWantOpenRef.current = next.wantOpen;
      onWantOpenChange(next.wantOpen);
    }
  });
  return null;
}

function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const baseDist = aspect < 0.75 ? 19.5 : 11.2;
    const elev = (40 * Math.PI) / 180;
    const targetY = -0.65;
    const y = targetY + Math.sin(elev) * baseDist;
    const z = Math.cos(elev) * baseDist;
    camera.position.set(0, y, z);
    camera.lookAt(0, targetY, 0);
  }, [camera, size.width, size.height]);

  return null;
}

function WebGLFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#05030a] p-6 text-center text-white/90">
      <p className="max-w-sm text-base">
        Trình duyệt này không hỗ trợ WebGL nên không hiện được bông hồng.
      </p>
    </div>
  );
}

export default function RoseCanvas() {
  const webglSupported = useMemo(() => hasWebGL(), []);
  const frozen = useMemo(() => readDevFrozenQuery(), []);
  const reducedMotion = useMemo(() => frozen === null && prefersReducedMotion(), [frozen]);
  const particles = useMemo(() => generateParticles(LANGUAGE_DATA, PARTICLE_COUNT, 1), []);

  const initialTimeline = useMemo<TimelineState>(() => {
    if (frozen !== null) {
      const want: 0 | 1 = frozen.open >= 0.5 ? 1 : 0;
      return {
        phase: 'idle',
        form: frozen.form,
        open: frozen.open,
        timer: 0,
        wantOpen: want,
        auto: false,
      };
    }
    return createTimeline({ reducedMotion });
  }, [frozen, reducedMotion]);

  const timelineRef = useRef<TimelineState>(initialTimeline);
  const formRef = useRef<number>(initialTimeline.form);
  const openRef = useRef<number>(initialTimeline.open);
  const lastUiWantOpenRef = useRef<0 | 1>(initialTimeline.wantOpen);
  const [wantOpen, setWantOpen] = useState<0 | 1>(initialTimeline.wantOpen);

  if (!webglSupported) {
    return <WebGLFallback />;
  }

  const handleToggle = () => {
    const next = toggleBloom(timelineRef.current, { reducedMotion });
    timelineRef.current = next;
    formRef.current = next.form;
    openRef.current = next.open;
    lastUiWantOpenRef.current = next.wantOpen;
    setWantOpen(next.wantOpen);
  };

  const handleReplay = () => {
    const next = triggerReplay(timelineRef.current);
    timelineRef.current = next;
    lastUiWantOpenRef.current = next.wantOpen;
    setWantOpen(next.wantOpen);
  };

  return (
    <div className="relative h-full w-full bg-[#05030a]">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 45, near: 0.1, far: 120, position: [0, 6.5, 8.6] }}
        fallback={<WebGLFallback />}
      >
        <color attach="background" args={['#05030a']} />
        <ResponsiveCamera />
        <TimelineDriver
          frozen={frozen}
          timelineRef={timelineRef}
          formRef={formRef}
          openRef={openRef}
          lastUiWantOpenRef={lastUiWantOpenRef}
          onWantOpenChange={setWantOpen}
        />
        <WordParticles
          particles={particles}
          formRef={formRef}
          openRef={openRef}
          reducedMotion={reducedMotion}
        />
        <OrbitControls
          target={[0, -0.65, 0]}
          enableDamping
          enablePan
          minDistance={1.1}
          maxDistance={36}
        />
      </Canvas>

      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex items-center justify-center gap-3">
        <Button
          type="button"
          size="lg"
          onClick={handleToggle}
          className="pointer-events-auto h-11 min-w-28 px-6 text-base sm:h-11 sm:px-6"
        >
          {wantOpen === 1 ? 'Khép' : 'Nở'}
        </Button>
        {!reducedMotion && (
          <Button
            type="button"
            variant="neutral"
            size="lg"
            onClick={handleReplay}
            className="pointer-events-auto h-11 px-4 text-sm sm:h-11 sm:px-4"
          >
            Tụ lại
          </Button>
        )}
      </div>
    </div>
  );
}
