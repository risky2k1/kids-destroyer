// keep in sync with lib/rose.ts, lib/bloom.ts and lib/formation.ts

import { DELAY_STAGGER, LAYER_STAGGER } from '../lib/bloom';
import { formationDefines } from '../lib/formation';
import { LAYER_COUNTS, STEM_LENGTH, STEM_RADIUS, shapeDefines } from '../lib/rose';

function fmtFloat(n: number): string {
  return Number.isInteger(n) ? `${n}.0` : `${n}`;
}

export function wordVertexShader(): string {
  const header = [
    shapeDefines(),
    formationDefines(),
    `#define STEM_LENGTH ${fmtFloat(STEM_LENGTH)}`,
    `#define STEM_RADIUS ${fmtFloat(STEM_RADIUS)}`,
    `#define LAYER_COUNT ${fmtFloat(LAYER_COUNTS.length)}`,
    `#define LAYER_STAGGER ${fmtFloat(LAYER_STAGGER)}`,
    `#define DELAY_STAGGER ${fmtFloat(DELAY_STAGGER)}`,
    `#define PI 3.14159265359`,
  ].join('\n');

  return `${header}

attribute float aRegion;
attribute vec4 aPart;
attribute float aPart2;
attribute vec2 aUV;
attribute vec3 aScatter;
attribute vec4 aTile;
attribute vec2 aSize;
attribute float aDelay;
attribute float aTint;

uniform float uForm;
uniform float uOpen;
uniform float uTime;

varying vec2 vUv;
varying vec3 vColor;
varying float vViewDist;
varying float vNearFade;
varying float vShimmer;

float easeInOut(float t) {
  float x = clamp(t, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float particleOpen(float globalOpen, float layer, float delay, float layerCount) {
  float denom = max(layerCount - 1.0, 1.0);
  float innerness = 1.0 - clamp(layer / denom, 0.0, 1.0);
  float offset = innerness * LAYER_STAGGER + clamp(delay, 0.0, 1.0) * DELAY_STAGGER;
  float span = 1.0 - LAYER_STAGGER - DELAY_STAGGER;
  return easeInOut((globalOpen - offset) / span);
}

float particleForm(float globalForm, float regionCode, float delay) {
  float regionOffset = regionCode < 0.5 ? FORM_REGION_STAGGER : 0.0;
  float offset = regionOffset + clamp(delay, 0.0, 1.0) * FORM_DELAY_STAGGER;
  float span = 1.0 - FORM_REGION_STAGGER - FORM_DELAY_STAGGER;
  return easeInOut((globalForm - offset) / span);
}

vec3 formationPosition(vec3 targetPos, vec3 scatterPos, float localForm, float delay, float time) {
  float t = clamp(localForm, 0.0, 1.0);
  float inv = 1.0 - t;
  float phase = delay * 6.2831853;

  vec3 drift = vec3(
    sin(time * 0.55 + phase),
    cos(time * 0.45 + phase * 1.3),
    sin(time * 0.5 + phase * 0.7 + 1.1)
  ) * (FORM_FLOAT_AMP * inv);

  vec3 basePos = mix(scatterPos + drift, targetPos, t);

  float swirlAng = inv > 0.0 ? FORM_SWIRL_RAD * pow(inv, 1.6) : 0.0;
  float cosA = cos(swirlAng);
  float sinA = sin(swirlAng);

  float rx = basePos.x * cosA - basePos.z * sinA;
  float rz = basePos.x * sinA + basePos.z * cosA;
  float arcY = sin(PI * t) * FORM_ARC_HEIGHT * (0.4 + 0.6 * delay);

  return vec3(rx, basePos.y + arcY, rz);
}

vec3 ambientPosition(vec3 anchor, vec4 part, float phase, float time) {
  float freqR = part.y;
  float freqY = part.z;
  float amp = part.w;

  float baseR = length(anchor.xz);
  float baseTheta = atan(anchor.z, anchor.x);

  float theta = baseTheta + time * (0.045 + freqR * 0.035);
  float r = baseR + sin(time * freqR + phase) * amp;
  float y = anchor.y + cos(time * freqY + phase * 1.37) * (amp * 1.4);

  return vec3(cos(theta) * r, y, sin(theta) * r);
}

vec4 basisToQuat(vec3 xAxis, vec3 yAxis, vec3 zAxis) {
  float m00 = xAxis.x; float m10 = xAxis.y; float m20 = xAxis.z;
  float m01 = yAxis.x; float m11 = yAxis.y; float m21 = yAxis.z;
  float m02 = zAxis.x; float m12 = zAxis.y; float m22 = zAxis.z;

  float trace = m00 + m11 + m22;
  vec4 q;
  if (trace > 0.0) {
    float s = sqrt(trace + 1.0) * 2.0;
    q = vec4((m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s);
  } else if (m00 > m11 && m00 > m22) {
    float s = sqrt(1.0 + m00 - m11 - m22) * 2.0;
    q = vec4(0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s);
  } else if (m11 > m22) {
    float s = sqrt(1.0 + m11 - m00 - m22) * 2.0;
    q = vec4((m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s);
  } else {
    float s = sqrt(1.0 + m22 - m00 - m11) * 2.0;
    q = vec4((m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s);
  }
  return normalize(q);
}

vec4 nlerpQuat(vec4 a, vec4 b, float t) {
  float signVal = dot(a, b) < 0.0 ? -1.0 : 1.0;
  return normalize(mix(a, b * signVal, t));
}

vec3 rotateByQuat(vec4 q, vec3 v) {
  vec3 t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

vec3 stemCenter(float t) {
  float cx = sin(t * 2.4) * SHAPE_STEM_CURVE_X * t;
  float cz = (cos(t * 1.8) - 1.0) * SHAPE_STEM_CURVE_Z * t;
  float cy = -t * STEM_LENGTH;
  return vec3(cx, cy, cz);
}

vec3 petalPos(vec4 part, float u, float v, float openVal) {
  float layer = part.x;
  float azimuth = part.y;
  float pLen = part.z;
  float pWidth = part.w;

  float layerFrac = layer / 4.0;
  float baseR = mix(
    mix(SHAPE_BUD_BASE_R_IN, SHAPE_BUD_BASE_R_OUT, layerFrac),
    mix(SHAPE_BLOOM_BASE_R_IN, SHAPE_BLOOM_BASE_R_OUT, layerFrac),
    openVal
  );
  float tilt = mix(
    mix(SHAPE_BUD_TILT_IN, SHAPE_BUD_TILT_OUT, layerFrac),
    mix(SHAPE_BLOOM_TILT_IN, SHAPE_BLOOM_TILT_OUT, layerFrac),
    openVal
  );
  float bend = mix(
    mix(SHAPE_BUD_BEND_IN, SHAPE_BUD_BEND_OUT, layerFrac),
    mix(SHAPE_BLOOM_BEND_IN, SHAPE_BLOOM_BEND_OUT, layerFrac),
    openVal
  );
  float curl = mix(0.0, mix(SHAPE_BLOOM_CURL_IN, SHAPE_BLOOM_CURL_OUT, layerFrac), openVal);

  float r = baseR;
  float y = 0.0;
  float ds = (pLen * u) / 6.0;
  for (int i = 0; i < 6; i++) {
    float s = ((float(i) + 0.5) * u) / 6.0;
    float ang = tilt + bend * s + curl * s * s;
    r += sin(ang) * ds;
    y += cos(ang) * ds;
  }

  float endAng = tilt + bend * u + curl * u * u;
  float widthEnv = pow(sin(PI * pow(clamp(u, 0.001, 0.999), 0.46)), 0.48);
  float halfW = pWidth * 0.5 * widthEnv;
  float lat = v * halfW;

  float cup = mix(SHAPE_BUD_CUP, SHAPE_BLOOM_CUP, openVal) * (v * v) * widthEnv * pWidth * 0.35;
  float ruffle = sin(v * SHAPE_RUFFLE_FREQ + layer * 1.3) * SHAPE_RUFFLE_AMP * openVal * u * u * abs(v);

  float normalShift = -cup + ruffle;
  r += cos(endAng) * normalShift;
  y += -sin(endAng) * normalShift;
  y = max(0.0, y);

  float wrap = mix(SHAPE_BUD_WRAP, SHAPE_BLOOM_WRAP, openVal);
  float rSafe = max(r, 0.34);
  float dPhi = (lat * wrap) / rSafe;
  float flatLat = lat * (1.0 - wrap);

  float phi = azimuth + dPhi;
  float cosP = cos(phi);
  float sinP = sin(phi);

  float x = r * cosP - flatLat * sinP;
  float z = r * sinP + flatLat * cosP;
  return vec3(x, y, z);
}

vec3 stemPos(float t, float theta) {
  vec3 c = stemCenter(t);
  float rad = STEM_RADIUS * (0.85 + 0.45 * t);
  return vec3(c.x + cos(theta) * rad, c.y, c.z + sin(theta) * rad);
}

vec3 leafPos(vec4 part, float lWidth, float u, float v, float openVal) {
  bool isSepal = part.x > 0.5;
  float attachY = part.y;
  float azimuth = part.z;
  float lLen = part.w;

  float tilt = isSepal ? mix(SHAPE_SEPAL_BUD_TILT, SHAPE_SEPAL_BLOOM_TILT, openVal) : SHAPE_LEAF_TILT;
  float bend = isSepal ? mix(SHAPE_SEPAL_BUD_BEND, SHAPE_SEPAL_BLOOM_BEND, openVal) : SHAPE_LEAF_DROOP;

  float baseT = clamp(-attachY / STEM_LENGTH, 0.0, 1.0);
  vec3 baseCenter = stemCenter(baseT);
  float baseR = isSepal ? SHAPE_SEPAL_BASE_R : STEM_RADIUS * (0.85 + 0.45 * baseT);

  float r = baseR;
  float y = baseCenter.y;
  float ds = (lLen * u) / 4.0;
  for (int i = 0; i < 4; i++) {
    float s = ((float(i) + 0.5) * u) / 4.0;
    float ang = tilt + bend * s;
    r += sin(ang) * ds;
    y += cos(ang) * ds;
  }

  float endAng = tilt + bend * u;
  float widthEnv = sin(PI * pow(clamp(u, 0.001, 0.999), 0.72));
  float lat = v * lWidth * 0.5 * widthEnv;
  float fold = SHAPE_LEAF_FOLD * abs(v) * widthEnv * lWidth;

  r += cos(endAng) * fold;
  y += -sin(endAng) * fold;

  float cosP = cos(azimuth);
  float sinP = sin(azimuth);
  float x = baseCenter.x + r * cosP - lat * sinP;
  float z = baseCenter.z + r * sinP + lat * cosP;
  return vec3(x, y, z);
}

void main() {
  vec3 camRight = normalize(vec3(modelViewMatrix[0][0], modelViewMatrix[1][0], modelViewMatrix[2][0]));
  vec3 camUp = normalize(vec3(modelViewMatrix[0][1], modelViewMatrix[1][1], modelViewMatrix[2][1]));
  vec3 camFwd = normalize(cross(camRight, camUp));

  float worldH = aSize.x;
  float worldW = aSize.x * aSize.y;
  vec3 worldPos;

  if (aRegion >= 2.5) {
    // Ambient floating words: camera-facing billboard with gentle roll & shimmer
    vec3 center = ambientPosition(aScatter, aPart, aPart2, uTime);
    float roll = sin(uTime * 0.4 + aPart2) * 0.14;
    float cr = cos(roll);
    float sr = sin(roll);
    vec3 bx = camRight * cr + camUp * sr;
    vec3 by = -camRight * sr + camUp * cr;

    worldPos = center + bx * (position.x * worldW) + by * (position.y * worldH);

    bool isGreen = aPart.x >= 0.5;
    vec3 pinkCol = vec3(0.95, 0.46, 0.72);
    vec3 greenCol = vec3(0.18, 0.82, 0.54);
    vColor = max((isGreen ? greenCol : pinkCol) * 0.34 + vec3(0.015, 0.015, 0.015) * aTint, vec3(0.0));
    vShimmer = 0.65 + 0.35 * sin(uTime * 1.4 + aPart2 * 2.3);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vViewDist = -mvPos.z;
    vNearFade = smoothstep(2.0, 5.2, vViewDist);
    vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);
    gl_Position = projectionMatrix * mvPos;
    return;
  }

  float eps = 0.002;
  vec3 center;
  vec3 du;
  vec3 dv;
  float rimFactor = 0.0;

  if (aRegion < 0.5) {
    float pOpen = particleOpen(uOpen, aPart.x, aDelay, LAYER_COUNT);
    float u = aUV.x;
    float v = aUV.y;
    float u0 = clamp(u - eps, 0.0, 1.0);
    float u1 = clamp(u + eps, 0.0, 1.0);
    float v0 = clamp(v - eps, -1.0, 1.0);
    float v1 = clamp(v + eps, -1.0, 1.0);

    center = petalPos(aPart, u, v, pOpen);
    du = petalPos(aPart, u1, v, pOpen) - petalPos(aPart, u0, v, pOpen);
    dv = petalPos(aPart, u, v1, pOpen) - petalPos(aPart, u, v0, pOpen);

    float layerFrac = aPart.x / max(LAYER_COUNT - 1.0, 1.0);
    vec3 deepPink = vec3(0.42, 0.03, 0.20);
    vec3 midPink = vec3(0.95, 0.34, 0.60);
    vec3 palePink = vec3(1.0, 0.86, 0.94);
    vec3 baseCol = mix(deepPink, midPink, clamp(layerFrac * 0.45 + u * 0.65, 0.0, 1.0));
    float rim = clamp(pow(u, 1.35) * 0.85 + abs(v) * 0.35 * u, 0.0, 1.0);
    rimFactor = rim * layerFrac;
    vec3 col = mix(baseCol, palePink, rim * (0.35 + 0.65 * layerFrac));
    float baseFade = smoothstep(0.03, 0.38, u);
    float funnelShade = mix(0.14, 1.0, clamp(layerFrac * 0.55 + u * 0.75, 0.0, 1.0)) * mix(0.32, 1.0, baseFade);
    // Linear-alpha 22k tuned gain: keeps silk-thread detail in bud and deep center in bloom
    float budAtten = mix(0.15, 0.34, pOpen);
    vColor = max(col * funnelShade * budAtten + vec3(0.012, 0.004, 0.01) * aTint, vec3(0.0));
  } else if (aRegion < 1.5) {
    float t = aUV.x;
    float theta = aUV.y;
    float t0 = clamp(t - eps, 0.0, 1.0);
    float t1 = clamp(t + eps, 0.0, 1.0);

    center = stemPos(t, theta);
    du = stemPos(t1, theta) - stemPos(t0, theta);
    dv = stemPos(t, theta + eps) - stemPos(t, theta - eps);

    vec3 emeraldTop = vec3(0.12, 0.78, 0.54);
    vec3 emeraldBot = vec3(0.05, 0.50, 0.38);
    float collarAtten = mix(0.62, 1.0, smoothstep(0.0, 0.22, t));
    vColor = max(mix(emeraldTop, emeraldBot, t) * 0.19 * collarAtten + vec3(0.008, 0.012, 0.01) * aTint, vec3(0.0));
  } else {
    float sOpen = particleOpen(uOpen, LAYER_COUNT - 1.0, aDelay, LAYER_COUNT);
    float u = aUV.x;
    float v = aUV.y;
    float u0 = clamp(u - eps, 0.0, 1.0);
    float u1 = clamp(u + eps, 0.0, 1.0);
    float v0 = clamp(v - eps, -1.0, 1.0);
    float v1 = clamp(v + eps, -1.0, 1.0);

    center = leafPos(aPart, aPart2, u, v, sOpen);
    du = leafPos(aPart, aPart2, u1, v, sOpen) - leafPos(aPart, aPart2, u0, v, sOpen);
    dv = leafPos(aPart, aPart2, u, v1, sOpen) - leafPos(aPart, aPart2, u, v0, sOpen);

    bool isSepal = aPart.x > 0.5;
    vec3 leafBase = isSepal ? vec3(0.12, 0.76, 0.48) : vec3(0.14, 0.76, 0.36);
    vec3 leafTip = isSepal ? vec3(0.24, 0.86, 0.58) : vec3(0.30, 0.88, 0.46);
    float leafGain = isSepal ? mix(0.20, 0.14, sOpen) : 0.25;
    vColor = max(mix(leafBase, leafTip, u) * leafGain + vec3(0.006, 0.012, 0.006) * aTint, vec3(0.0));
  }

  vec3 xAxis = normalize(du);
  vec3 rawZ = normalize(cross(du, dv));
  vec3 zAxis = normalize(rawZ - xAxis * dot(rawZ, xAxis));
  vec3 yAxis = normalize(cross(zAxis, xAxis));

  float pForm = particleForm(uForm, aRegion, aDelay);

  // Subtle organic breathing on formed surfaces
  float breathePhase = uTime * 1.25 + aDelay * 6.28318 + aUV.x * 3.0;
  float breatheAmp = 0.028 * (0.25 + 0.75 * aUV.x) * (0.7 + 0.5 * uOpen) * pForm;
  center += zAxis * (sin(breathePhase) * breatheAmp);

  vec3 formedPos = formationPosition(center, aScatter, pForm, aDelay, uTime);

  // Interpolate free-floating camera billboard basis -> surface basis via Shepperd + nlerp
  vec3 localOffset = vec3(position.x * worldW, position.y * worldH, 0.0);
  if (pForm >= 0.999) {
    worldPos = formedPos + xAxis * localOffset.x + yAxis * localOffset.y;
  } else {
    float freeRoll = (aDelay - 0.5) * 0.65 + sin(uTime * 0.35 + aDelay * 6.28318) * 0.18;
    float cr = cos(freeRoll);
    float sr = sin(freeRoll);
    vec3 freeX = camRight * cr + camUp * sr;
    vec3 freeY = -camRight * sr + camUp * cr;
    vec4 qFree = basisToQuat(freeX, freeY, camFwd);
    vec4 qSurf = basisToQuat(xAxis, yAxis, zAxis);
    vec4 qBlend = nlerpQuat(qFree, qSurf, pForm);
    worldPos = formedPos + rotateByQuat(qBlend, localOffset);
  }

  // Slightly boost floating cloud visibility before words overlap into the dense bud
  // 0.63: the 117-language phrases carry 1.58x the ink of the 7 the gains were tuned on
  vColor *= mix(1.45, 1.0, pForm) * 0.63;
  vShimmer = 1.0 + rimFactor * 0.14 * sin(uTime * 2.1 + aDelay * 31.4159);

  vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
  vViewDist = -mvPos.z;
  vNearFade = mix(smoothstep(1.4, 4.0, vViewDist), 1.0, pForm);
  vUv = vec2(aTile.x + uv.x * aTile.z, aTile.y + uv.y * aTile.w);

  gl_Position = projectionMatrix * mvPos;
}
`;
}

export const wordFragmentShader = `
uniform sampler2D uAtlas;

varying vec2 vUv;
varying vec3 vColor;
varying float vViewDist;
varying float vNearFade;
varying float vShimmer;

void main() {
  float alpha = texture2D(uAtlas, vUv).a;
  if (alpha < 0.02) discard;

  float distFade = 1.0 - smoothstep(22.0, 46.0, vViewDist) * 0.5;
  float closeBoost = mix(1.08, 0.92, smoothstep(1.5, 9.0, vViewDist));
  vec3 col = vColor * closeBoost * vShimmer;

  // Fix alpha^2: AdditiveBlending multiplies RGB by SRC_ALPHA once, so output un-premultiplied col
  gl_FragColor = vec4(col, alpha * distFade * vNearFade);
}
`;
