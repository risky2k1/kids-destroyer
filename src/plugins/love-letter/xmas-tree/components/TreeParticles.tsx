'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildAtlas } from '@/plugins/love-letter/shared';
import { REGION_CODE, type TreeParticleSeed } from '../lib/particles';
import {
  effectiveSnowDensity,
  hushFactors,
  starSwayAngle,
  type TreeTimelineState,
} from '../lib/timeline';
import { xmasFragmentShader, xmasVertexShader } from '../shaders/word';

interface TreeParticlesProps {
  particles: TreeParticleSeed[];
  timelineRef: React.RefObject<TreeTimelineState>;
  reducedMotion: boolean;
}

export function TreeParticles({ particles, timelineRef, reducedMotion }: TreeParticlesProps) {
  const { gl } = useThree();
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  const atlas = useMemo(() => {
    const texts = particles.map((p) => p.text);
    const built = buildAtlas(texts);
    const texture = new THREE.CanvasTexture(built.canvas);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    texture.needsUpdate = true;
    return { ...built, texture };
  }, [particles, gl]);

  const geometry = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1);
    const instanced = new THREE.InstancedBufferGeometry();
    instanced.index = base.index;
    instanced.attributes.position = base.attributes.position;
    instanced.attributes.uv = base.attributes.uv;
    base.dispose();

    const count = particles.length;
    const regions = new Float32Array(count);
    const targets = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const basisXs = new Float32Array(count * 3);
    const basisZs = new Float32Array(count * 3);
    const metas = new Float32Array(count * 4);
    const tiles = new Float32Array(count * 4);
    const sizes = new Float32Array(count * 2);
    const delays = new Float32Array(count);
    const tints = new Float32Array(count);

    const { layout, index } = atlas;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      regions[i] = REGION_CODE[p.region];

      targets[i * 3] = p.target[0];
      targets[i * 3 + 1] = p.target[1];
      targets[i * 3 + 2] = p.target[2];

      origins[i * 3] = p.origin[0];
      origins[i * 3 + 1] = p.origin[1];
      origins[i * 3 + 2] = p.origin[2];

      basisXs[i * 3] = p.basisX[0];
      basisXs[i * 3 + 1] = p.basisX[1];
      basisXs[i * 3 + 2] = p.basisX[2];

      basisZs[i * 3] = p.basisZ[0];
      basisZs[i * 3 + 1] = p.basisZ[1];
      basisZs[i * 3 + 2] = p.basisZ[2];

      metas[i * 4] = p.meta[0];
      metas[i * 4 + 1] = p.meta[1];
      metas[i * 4 + 2] = p.meta[2];
      metas[i * 4 + 3] = p.meta[3];

      const tileIdx = index.get(p.text) ?? 0;
      const tile = layout.tiles[tileIdx];
      const u0 = tile.x / layout.width;
      const uw = tile.w / layout.width;
      const v0 = 1 - (tile.y + tile.h) / layout.height;
      const vh = tile.h / layout.height;

      tiles[i * 4] = u0;
      tiles[i * 4 + 1] = v0;
      tiles[i * 4 + 2] = uw;
      tiles[i * 4 + 3] = vh;

      sizes[i * 2] = p.size;
      sizes[i * 2 + 1] = tile.w / tile.h;

      delays[i] = p.delay;
      tints[i] = p.tint;
    }

    instanced.setAttribute('aRegion', new THREE.InstancedBufferAttribute(regions, 1));
    instanced.setAttribute('aTarget', new THREE.InstancedBufferAttribute(targets, 3));
    instanced.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
    instanced.setAttribute('aBasisX', new THREE.InstancedBufferAttribute(basisXs, 3));
    instanced.setAttribute('aBasisZ', new THREE.InstancedBufferAttribute(basisZs, 3));
    instanced.setAttribute('aMeta', new THREE.InstancedBufferAttribute(metas, 4));
    instanced.setAttribute('aTile', new THREE.InstancedBufferAttribute(tiles, 4));
    instanced.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 2));
    instanced.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delays, 1));
    instanced.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    instanced.instanceCount = count;

    return instanced;
  }, [particles, atlas]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: xmasVertexShader(),
      fragmentShader: xmasFragmentShader,
      uniforms: {
        uElapsed: { value: 0 },
        uIdleTime: { value: 0 },
        uReplayFade: { value: 1 },
        uSnowDensity: { value: 1 },
        uTreeDim: { value: 1 },
        uStarSway: { value: 0 },
        uAtlas: { value: atlas.texture },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
  }, [atlas.texture]);

  useEffect(() => {
    materialRef.current = material;
    return () => {
      materialRef.current = null;
      material.dispose();
    };
  }, [material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      atlas.texture.dispose();
    };
  }, [atlas.texture]);

  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;
    const st = timelineRef.current;
    const { treeDim } = hushFactors(st.elapsed);
    mat.uniforms.uElapsed.value = st.elapsed;
    mat.uniforms.uIdleTime.value = reducedMotion ? 0 : st.idleTime;
    mat.uniforms.uReplayFade.value = st.replayFade;
    mat.uniforms.uSnowDensity.value = effectiveSnowDensity(st);
    mat.uniforms.uTreeDim.value = treeDim;
    mat.uniforms.uStarSway.value = starSwayAngle(st.elapsed, reducedMotion);
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
