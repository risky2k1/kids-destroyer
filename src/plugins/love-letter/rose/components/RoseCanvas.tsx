'use client';

import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/themes/neobrutal/ui/button';
import rawData from '../data/LanguageData.json';
import { AUTO_BLOOM_DELAY, stepOpen } from '../lib/bloom';
import { PARTICLE_COUNT, generateParticles, type LanguageEntry } from '../lib/particles';
import { WordParticles } from './WordParticles';

const LANGUAGE_DATA: LanguageEntry[] = rawData;

function readDevFrozenOpen(): number | null {
  // Dev-only query (?open=0..1) to freeze bloom progress for headless screenshots.
  if (process.env.NODE_ENV === 'production' || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('open');
  if (raw === null) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.min(1, parsed));
}

interface BloomDriverProps {
  target: 0 | 1;
  frozen: number | null;
  openRef: React.RefObject<number>;
}

function BloomDriver({ target, frozen, openRef }: BloomDriverProps) {
  useFrame((_, delta) => {
    if (frozen !== null) {
      openRef.current = frozen;
      return;
    }
    openRef.current = stepOpen(openRef.current, target, Math.min(delta, 0.1));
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

export default function RoseCanvas() {
  const webglSupported = useMemo(() => hasWebGL(), []);
  const frozenOpen = useMemo(() => readDevFrozenOpen(), []);
  const particles = useMemo(() => generateParticles(LANGUAGE_DATA, PARTICLE_COUNT, 1), []);
  const [target, setTarget] = useState<0 | 1>(() =>
    frozenOpen !== null && frozenOpen >= 0.5 ? 1 : 0,
  );
  const openRef = useRef<number>(frozenOpen ?? 0);

  useEffect(() => {
    if (!webglSupported || frozenOpen !== null) return;
    const timer = window.setTimeout(() => {
      setTarget(1);
    }, AUTO_BLOOM_DELAY * 1000);
    return () => window.clearTimeout(timer);
  }, [webglSupported, frozenOpen]);

  if (!webglSupported) {
    return <WebGLFallback />;
  }

  const toggle = () => {
    setTarget((prev) => (prev === 1 ? 0 : 1));
  };

  return (
    <div className="relative h-full w-full bg-[#05030a]">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 45, near: 0.1, far: 100, position: [0, 6.5, 8.6] }}
        fallback={<WebGLFallback />}
      >
        <color attach="background" args={['#05030a']} />
        <ResponsiveCamera />
        <BloomDriver target={target} frozen={frozenOpen} openRef={openRef} />
        <WordParticles particles={particles} openRef={openRef} />
        <OrbitControls
          target={[0, -0.65, 0]}
          enableDamping
          enablePan
          minDistance={1.1}
          maxDistance={36}
        />
      </Canvas>

      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-10 flex justify-center">
        <Button
          type="button"
          onClick={toggle}
          className="pointer-events-auto h-11 min-w-28 px-6 text-base"
        >
          {target === 1 ? 'Khép' : 'Nở'}
        </Button>
      </div>
    </div>
  );
}
