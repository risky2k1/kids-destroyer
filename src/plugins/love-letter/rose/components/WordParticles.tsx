'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildAtlas } from '@/plugins/love-letter/shared';
import { REGION_CODE, type ParticleSeed } from '../lib/particles';
import { wordFragmentShader, wordVertexShader } from '../shaders/word';

interface WordParticlesProps {
  particles: ParticleSeed[];
  formRef: React.RefObject<number>;
  openRef: React.RefObject<number>;
  reducedMotion: boolean;
}

export function WordParticles({ particles, formRef, openRef, reducedMotion }: WordParticlesProps) {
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
    const parts = new Float32Array(count * 4);
    const parts2 = new Float32Array(count);
    const uvs = new Float32Array(count * 2);
    const scatters = new Float32Array(count * 3);
    const tiles = new Float32Array(count * 4);
    const sizes = new Float32Array(count * 2);
    const delays = new Float32Array(count);
    const tints = new Float32Array(count);

    const { layout, index } = atlas;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      regions[i] = REGION_CODE[p.region];

      parts[i * 4] = p.part[0];
      parts[i * 4 + 1] = p.part[1];
      parts[i * 4 + 2] = p.part[2];
      parts[i * 4 + 3] = p.part[3];
      parts2[i] = p.part[4];

      uvs[i * 2] = p.uv[0];
      uvs[i * 2 + 1] = p.uv[1];

      scatters[i * 3] = p.scatter[0];
      scatters[i * 3 + 1] = p.scatter[1];
      scatters[i * 3 + 2] = p.scatter[2];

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
    instanced.setAttribute('aPart', new THREE.InstancedBufferAttribute(parts, 4));
    instanced.setAttribute('aPart2', new THREE.InstancedBufferAttribute(parts2, 1));
    instanced.setAttribute('aUV', new THREE.InstancedBufferAttribute(uvs, 2));
    instanced.setAttribute('aScatter', new THREE.InstancedBufferAttribute(scatters, 3));
    instanced.setAttribute('aTile', new THREE.InstancedBufferAttribute(tiles, 4));
    instanced.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 2));
    instanced.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delays, 1));
    instanced.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    instanced.instanceCount = count;

    return instanced;
  }, [particles, atlas]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: wordVertexShader(),
      fragmentShader: wordFragmentShader,
      uniforms: {
        uForm: { value: 0 },
        uOpen: { value: 0 },
        uTime: { value: 0 },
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

  useFrame((_, delta) => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uForm.value = formRef.current;
    mat.uniforms.uOpen.value = openRef.current;
    if (reducedMotion) {
      mat.uniforms.uTime.value = 0;
    } else {
      mat.uniforms.uTime.value += Math.min(delta, 0.1);
    }
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
