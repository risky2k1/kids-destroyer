// keep in sync with lib/timeline.ts and lib/tree.ts

import { EASE_GLSL, QUAT_GLSL } from '@/plugins/love-letter/shared';
import { timelineDefines } from '../lib/timeline';

export function xmasVertexShader(): string {
  const header = [timelineDefines(), `#define PI 3.14159265359`].join('\n');

  return `${header}

attribute float aRegion;
attribute vec3 aTarget;
attribute vec3 aOrigin;
attribute vec3 aBasisX;
attribute vec3 aBasisZ;
attribute vec4 aMeta;
attribute vec4 aTile;
attribute vec2 aSize;
attribute float aDelay;
attribute float aTint;

uniform float uElapsed;
uniform float uIdleTime;
uniform float uReplayFade;
uniform float uSnowDensity;
uniform float uTreeDim;
uniform float uStarSway;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vViewDist;
varying float vNearFade;
varying float vShimmer;
${EASE_GLSL}
${QUAT_GLSL}

vec3 rotY(vec3 v, float ang) {
  float c = cos(ang);
  float s = sin(ang);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

void hideVertex() {
  vUv = vec2(0.0);
  vColor = vec3(0.0);
  vAlpha = 0.0;
  vViewDist = 100.0;
  vNearFade = 0.0;
  vShimmer = 1.0;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}

void main() {
  vec3 camRight = normalize(vec3(modelViewMatrix[0][0], modelViewMatrix[1][0], modelViewMatrix[2][0]));
  vec3 camUp = normalize(vec3(modelViewMatrix[0][1], modelViewMatrix[1][1], modelViewMatrix[2][1]));
  vec3 camFwd = normalize(cross(camRight, camUp));

  float worldH = aSize.x;
  float worldW = aSize.x * aSize.y;
  // 0.63 matches the 117-language ink density calibration from /rose
  float inkScale = 0.63;

  // 0. Cloud — soft translucent blue-white clusters above; untouched by uReplayFade
  if (aRegion < 0.5) {
    float edgeFade = aMeta.y;
    float driftSpeed = aMeta.z;
    float phase = aMeta.w;

    vec3 center = aTarget + vec3(
      sin(uIdleTime * driftSpeed + phase) * 0.45,
      cos(uIdleTime * driftSpeed * 0.7 + phase * 1.3) * 0.08,
      cos(uIdleTime * driftSpeed * 0.8 + phase * 0.9) * 0.28
    );

    float roll = sin(uIdleTime * 0.25 + phase) * 0.08;
    float cr = cos(roll);
    float sr = sin(roll);
    vec3 bx = camRight * cr + camUp * sr;
    vec3 by = -camRight * sr + camUp * cr;

    vec3 worldPos = center + bx * (position.x * worldW) + by * (position.y * worldH);
    vec3 coolBlue = vec3(0.54, 0.73, 0.95);
    vec3 mistWhite = vec3(0.84, 0.92, 0.99);
    vec3 baseCol = mix(coolBlue, mistWhite, edgeFade);
    vColor = max(baseCol * (0.145 * edgeFade * inkScale) + vec3(0.004, 0.005, 0.007) * aTint, vec3(0.0));
    vAlpha = 1.0;
    vShimmer = 0.9 + 0.1 * sin(uIdleTime * 0.7 + phase);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    vNearFade = smoothstep(1.8, 4.8, vViewDist);
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  // 1. Snow — continuous falling loop with smooth top/bottom fade & hush density thinning; untouched by uReplayFade
  if (aRegion < 1.5) {
    float densityKeep = smoothstep(aDelay - 0.08, aDelay + 0.08, uSnowDensity);
    if (densityKeep <= 0.005) {
      hideVertex();
      return;
    }

    float fallSpeed = aMeta.x;
    float swayAmp = aMeta.y;
    float swayFreq = aMeta.z;
    float phase = aMeta.w;

    float frac = fract(uIdleTime * fallSpeed + phase);
    float loopFade = smoothstep(0.0, 0.12, frac) * (1.0 - smoothstep(0.86, 1.0, frac));
    if (loopFade <= 0.005) {
      hideVertex();
      return;
    }

    float y = mix(aOrigin.y, aOrigin.z, frac);
    float swayAngle = uIdleTime * swayFreq + phase * 6.2831853;
    vec3 center = vec3(
      aTarget.x + sin(swayAngle) * swayAmp,
      y,
      aTarget.z + cos(swayAngle * 0.85 + 1.1) * swayAmp * 0.85
    );

    float roll = sin(swayAngle * 0.7) * 0.16;
    float cr = cos(roll);
    float sr = sin(roll);
    vec3 bx = camRight * cr + camUp * sr;
    vec3 by = -camRight * sr + camUp * cr;

    vec3 worldPos = center + bx * (position.x * worldW) + by * (position.y * worldH);
    vec3 snowCol = mix(vec3(0.76, 0.89, 1.0), vec3(0.97, 0.99, 1.0), aDelay);
    vColor = max(snowCol * (0.24 * inkScale) + vec3(0.006, 0.007, 0.01) * aTint, vec3(0.0));
    vAlpha = loopFade * densityKeep;
    vShimmer = 0.8 + 0.2 * sin(uIdleTime * 1.9 + phase * 12.566);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    vNearFade = smoothstep(1.8, 4.8, vViewDist);
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  // Regions 2..6 belong to the tree and star — fade together on replay
  if (uReplayFade <= 0.002) {
    hideVertex();
    return;
  }

  // 2. Trunk — warm amber rising upward from base first (0.80s - 2.60s)
  if (aRegion < 2.5) {
    float trunkProg = easeInOut((uElapsed - TL_TRUNK_START) / (TL_TRUNK_END - TL_TRUNK_START));
    float hNorm = aMeta.x;
    float localG = easeInOut((trunkProg - hNorm * 0.82) / 0.18);
    if (localG <= 0.002) {
      hideVertex();
      return;
    }

    vec3 center = mix(aOrigin, aTarget, localG);
    vec3 xAxis = normalize(aBasisX);
    vec3 zAxis = normalize(aBasisZ);
    vec3 yAxis = normalize(cross(zAxis, xAxis));

    float scale = mix(0.25, 1.0, localG);
    vec3 worldPos = center + xAxis * (position.x * worldW * scale) + yAxis * (position.y * worldH * scale);

    vec3 deepAmber = vec3(0.76, 0.33, 0.07);
    vec3 honeyAmber = vec3(0.99, 0.62, 0.22);
    vec3 baseCol = mix(deepAmber, honeyAmber, clamp(0.25 + hNorm * 0.55 + aDelay * 0.2, 0.0, 1.0));
    // Compensate cylinder taper + tuck trunk softly inside upper canopy so exposed lower amber pops without slicing upper tiers
    float taperAtten = mix(1.0, 0.24, smoothstep(0.18, 0.85, hNorm));
    vColor = max(baseCol * (0.44 * taperAtten * inkScale * uTreeDim) + vec3(0.012, 0.006, 0.002) * aTint, vec3(0.0));
    vAlpha = localG * uReplayFade;
    vShimmer = 0.94 + 0.06 * sin(uIdleTime * 1.1 + aDelay * 15.0);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    vNearFade = 1.0;
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  // 3. Foliage — 6 conical tiers growing bottom-to-top, unfurling outward from trunk
  if (aRegion < 3.5) {
    float tier = aMeta.x;
    float radialFrac = aMeta.y;
    float hInTier = aMeta.z;

    float tStart = TL_TIER_BASE_START + tier * TL_TIER_STEP;
    float tierProg = easeInOut((uElapsed - tStart) / TL_TIER_DURATION);
    float localG = easeInOut((tierProg - radialFrac * 0.30 - aDelay * 0.14) / 0.56);
    if (localG <= 0.002) {
      hideVertex();
      return;
    }

    vec3 center = mix(aOrigin, aTarget, localG);
    center.y += sin(PI * localG) * 0.16 * radialFrac;

    vec3 xAxis = normalize(aBasisX);
    vec3 zAxis = normalize(aBasisZ);
    vec3 yAxis = normalize(cross(zAxis, xAxis));

    // Gentle evergreen breathing once grown
    float breathe = sin(uIdleTime * 1.15 + aDelay * 6.28318 + tier * 0.9) * 0.018 * radialFrac * localG;
    center += zAxis * breathe;

    float scale = mix(0.25, 1.0, localG);
    vec3 worldPos = center + xAxis * (position.x * worldW * scale) + yAxis * (position.y * worldH * scale);

    vec3 corePine = vec3(0.04, 0.38, 0.22);
    vec3 emeraldPine = vec3(0.14, 0.86, 0.46);
    vec3 frostTip = vec3(0.54, 0.96, 0.74);
    vec3 col = mix(corePine, emeraldPine, clamp(radialFrac * 0.88 + hInTier * 0.18, 0.0, 1.0));
    col = mix(col, frostTip, smoothstep(0.82, 1.0, radialFrac) * 0.48);

    float depthShade = mix(0.36, 1.0, radialFrac);
    float tierBoost = mix(0.95, 1.18, tier / 5.0);
    vColor = max(col * (0.46 * depthShade * tierBoost * inkScale * uTreeDim) + vec3(0.006, 0.014, 0.008) * aTint, vec3(0.0));
    vAlpha = localG * uReplayFade;
    vShimmer = 0.92 + 0.08 * sin(uIdleTime * 1.6 + aDelay * 24.0);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    vNearFade = 1.0;
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  // 4. Ornaments — falling from cloud, landing strictly after their tier finishes
  if (aRegion < 4.5) {
    float colorKind = aMeta.y;
    float landTime = aMeta.z;
    float isBauble = aMeta.w;

    float startFall = landTime - TL_ORNAMENT_FALL_DURATION;
    float rawP = (uElapsed - startFall) / TL_ORNAMENT_FALL_DURATION;
    if (rawP <= 0.0) {
      hideVertex();
      return;
    }

    float p = clamp(rawP, 0.0, 1.0);
    float ep = easeInOut(p);
    float inv = 1.0 - ep;
    float appear = smoothstep(0.0, 0.18, p);

    vec3 flutter = vec3(
      sin(p * 7.5 + aDelay * 6.28318),
      0.0,
      cos(p * 6.5 + aDelay * 6.28318 + 1.0)
    ) * (0.26 * inv);
    vec3 center = mix(aOrigin, aTarget, ep) + flutter;

    vec3 xAxis = normalize(aBasisX);
    vec3 zAxis = normalize(aBasisZ);
    vec3 yAxis = normalize(cross(zAxis, xAxis));

    vec3 localOffset = vec3(position.x * worldW, position.y * worldH, 0.0);
    vec3 worldPos;
    if (ep >= 0.999) {
      worldPos = center + xAxis * localOffset.x + yAxis * localOffset.y;
    } else {
      float freeRoll = (aDelay - 0.5) * 0.5 + sin(uIdleTime * 1.4 + aDelay * 6.28318) * 0.18;
      float cr = cos(freeRoll);
      float sr = sin(freeRoll);
      vec3 freeX = camRight * cr + camUp * sr;
      vec3 freeY = -camRight * sr + camUp * cr;
      vec4 qFree = basisToQuat(freeX, freeY, camFwd);
      vec4 qSurf = basisToQuat(xAxis, yAxis, zAxis);
      vec4 qBlend = nlerpQuat(qFree, qSurf, ep);
      worldPos = center + rotateByQuat(qBlend, localOffset);
    }

    vec3 col;
    if (colorKind < 0.5) {
      col = vec3(1.0, 0.22, 0.36); // ruby red
    } else if (colorKind < 1.5) {
      col = vec3(1.0, 0.80, 0.28); // warm gold
    } else if (colorKind < 2.5) {
      col = vec3(1.0, 0.94, 0.78); // warm cream
    } else {
      col = vec3(0.40, 0.85, 1.0); // ice blue
    }

    float gain = isBauble > 0.5 ? 0.44 : 0.38;
    float twinkle = mix(1.0, 0.76 + 0.32 * sin(uIdleTime * 2.5 + aDelay * 37.699), smoothstep(0.95, 1.0, p));
    vColor = max(col * (gain * inkScale * uTreeDim) + vec3(0.01, 0.01, 0.01) * aTint, vec3(0.0));
    vAlpha = appear * uReplayFade;
    vShimmer = twinkle;

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    // Near-fade only while falling; settled ornaments stay crisp on close zoom
    vNearFade = mix(smoothstep(1.8, 4.8, vViewDist), 1.0, smoothstep(0.85, 1.0, p));
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  // 5. Star Core — single Vietnamese hero phrase dropping 11.60s-13.80s, shrinking 0.24 -> 0.11 on burst
  if (aRegion < 5.5) {
    float rawFall = (uElapsed - TL_STAR_FALL_START) / (TL_STAR_FALL_END - TL_STAR_FALL_START);
    if (rawFall <= 0.0) {
      hideVertex();
      return;
    }

    float fallP = easeInOut(clamp(rawFall, 0.0, 1.0));
    float burstP = easeInOut(clamp((uElapsed - TL_STAR_BURST_START) / (TL_STAR_BURST_END - TL_STAR_BURST_START), 0.0, 1.0));
    float appear = smoothstep(0.0, 0.12, clamp(rawFall, 0.0, 1.0));

    vec3 center = mix(aOrigin, aTarget, fallP);
    center.x += sin(fallP * PI * 2.0) * 0.16 * (1.0 - fallP);

    float coreH = mix(0.24, 0.11, burstP);
    float coreW = coreH * aSize.y;
    vec3 worldPos = center + camRight * (position.x * coreW) + camUp * (position.y * coreH);

    // Bright readable warm-ivory core; never dimmed by hush so it commands focus during descent
    vec3 heroCol = vec3(1.0, 0.96, 0.80);
    vColor = heroCol * mix(1.05, 0.92, burstP);
    vAlpha = appear * uReplayFade;
    vShimmer = 0.94 + 0.08 * sin(uIdleTime * 2.2);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    // Near-fade only while descending; stays crystal clear at the star center on close zoom
    vNearFade = mix(smoothstep(1.8, 4.8, vViewDist), 1.0, smoothstep(0.85, 1.0, fallP));
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  // 6. Star Rays — 950 random words forming a 3D 5-pointed star (13.80s - 15.00s)
  float rawBurst = (uElapsed - TL_STAR_BURST_START) / (TL_STAR_BURST_END - TL_STAR_BURST_START);
  if (rawBurst <= 0.0) {
    hideVertex();
    return;
  }

  float bP = easeInOut(clamp((rawBurst - aDelay * 0.22) / 0.78, 0.0, 1.0));
  if (bP <= 0.002) {
    hideVertex();
    return;
  }

  float radialSpan = aMeta.y;
  float radialFrac = aMeta.z;

  // Clamp width to remaining distance to star perimeter while preserving aspect ratio
  float effW = min(worldW, radialSpan);
  float effH = worldH * (effW / max(worldW, 0.001));
  float burstScale = mix(0.25, 1.0, bP);
  effW *= burstScale;
  effH *= burstScale;

  // Inner-edge anchor at aTarget (r >= 0.23) + horizontal flip on left/back arms so words read left-to-right
  vec3 outDir = normalize(aBasisX);
  vec3 nDir = normalize(aBasisZ);
  bool flipRead = (nDir.z >= 0.0) ? (outDir.x < 0.0) : (outDir.x > 0.0);
  vec3 readX = flipRead ? -outDir : outDir;
  vec3 readZ = nDir;
  vec3 readY = normalize(cross(readZ, readX));

  float anchorX = flipRead ? (position.x - 0.5) * effW : (position.x + 0.5) * effW;
  float anchorY = position.y * effH;

  // Apply gentle ±20 deg yaw sway around star center (starts at exact 0 rad at 13.80s)
  vec3 relAnchor = mix(vec3(0.0), aTarget - aOrigin, bP);
  vec3 swayedCenter = aOrigin + rotY(relAnchor, uStarSway);
  vec3 sx = rotY(readX, uStarSway);
  vec3 sy = rotY(readY, uStarSway);
  vec3 sz = rotY(readZ, uStarSway);

  vec3 localOff = vec3(anchorX, anchorY, 0.0);
  vec3 worldPos;
  if (bP >= 0.999) {
    worldPos = swayedCenter + sx * localOff.x + sy * localOff.y;
  } else {
    vec4 qFree = basisToQuat(camRight, camUp, camFwd);
    vec4 qStar = basisToQuat(sx, sy, sz);
    vec4 qBlend = nlerpQuat(qFree, qStar, bP);
    worldPos = swayedCenter + rotateByQuat(qBlend, localOff);
  }

  vec3 innerGold = vec3(1.0, 0.72, 0.22);
  vec3 midGold = vec3(1.0, 0.87, 0.42);
  vec3 tipWhiteGold = vec3(1.0, 0.96, 0.80);
  vec3 col = mix(innerGold, midGold, clamp(radialFrac * 1.1, 0.0, 1.0));
  col = mix(col, tipWhiteGold, smoothstep(0.68, 1.0, radialFrac));

  float innerAtten = mix(0.62, 1.18, smoothstep(0.0, 0.65, radialFrac));
  vColor = max(col * (0.56 * innerAtten * inkScale) + vec3(0.012, 0.01, 0.005) * aTint, vec3(0.0));
  vAlpha = smoothstep(0.0, 0.2, bP) * uReplayFade;
  vShimmer = 0.84 + 0.22 * sin(uIdleTime * 2.8 + aDelay * 31.4159);

  vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
  vViewDist = -mvPos.z;
  vNearFade = 1.0;
  vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
  gl_Position = projectionMatrix * mvPos;
}
`;
}

export const xmasFragmentShader = `
uniform sampler2D uAtlas;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
varying float vViewDist;
varying float vNearFade;
varying float vShimmer;

void main() {
  if (vAlpha < 0.005 || vNearFade < 0.005) discard;
  float alpha = texture2D(uAtlas, vUv).a;
  if (alpha < 0.02) discard;

  float distFade = 1.0 - smoothstep(26.0, 56.0, vViewDist) * 0.45;
  float closeBoost = mix(1.06, 0.94, smoothstep(1.2, 10.0, vViewDist));
  vec3 col = vColor * closeBoost * vShimmer;

  gl_FragColor = vec4(col, alpha * vAlpha * distFade * vNearFade);
}
`;
