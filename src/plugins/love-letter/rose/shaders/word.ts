// keep in sync with lib/rose.ts and lib/bloom.ts

import { DELAY_STAGGER, LAYER_STAGGER } from '../lib/bloom';
import { LAYER_COUNTS, STEM_LENGTH, STEM_RADIUS, shapeDefines } from '../lib/rose';

function fmtFloat(n: number): string {
  return Number.isInteger(n) ? `${n}.0` : `${n}`;
}

export function wordVertexShader(): string {
  const header = [
    shapeDefines(),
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
attribute vec4 aTile;
attribute vec2 aSize;
attribute float aDelay;
attribute float aTint;

uniform float uOpen;
uniform float uTime;

varying vec2 vUv;
varying vec3 vColor;
varying float vViewDist;

float easeInOut(float t) {
  float x = clamp(t, 0.0, 1.0);
  return x * x * (3.0 - 2.0 * x);
}

float particleOpen(float globalOpen, float layer, float delay, float layerCount) {
  float denom = max(layerCount - 1.0, 1.0);
  float innerness = 1.0 - clamp(layer / denom, 0.0, 1.0);
  float offset = innerness * LAYER_STAGGER + clamp(delay, 0.0, 1.0) * DELAY_STAGGER;
  float span = 1.0 - LAYER_STAGGER - DELAY_STAGGER;
  return easeInOut((globalOpen - offset) / span);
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
  float eps = 0.002;
  vec3 center;
  vec3 du;
  vec3 dv;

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
    vec3 palePink = vec3(1.0, 0.84, 0.92);
    vec3 baseCol = mix(deepPink, midPink, clamp(layerFrac * 0.45 + u * 0.65, 0.0, 1.0));
    float rim = clamp(pow(u, 1.35) * 0.85 + abs(v) * 0.35 * u, 0.0, 1.0);
    vec3 col = mix(baseCol, palePink, rim * (0.35 + 0.65 * layerFrac));
    float baseFade = smoothstep(0.03, 0.36, u);
    float funnelShade = mix(0.14, 1.0, clamp(layerFrac * 0.55 + u * 0.75, 0.0, 1.0)) * mix(0.35, 1.0, baseFade);
    float budAtten = mix(0.46, 0.82, pOpen);
    vColor = col * funnelShade * budAtten + vec3(0.03, 0.01, 0.025) * aTint;
  } else if (aRegion < 1.5) {
    float t = aUV.x;
    float theta = aUV.y;
    float t0 = clamp(t - eps, 0.0, 1.0);
    float t1 = clamp(t + eps, 0.0, 1.0);

    center = stemPos(t, theta);
    du = stemPos(t1, theta) - stemPos(t0, theta);
    dv = stemPos(t, theta + eps) - stemPos(t, theta - eps);

    vec3 emeraldTop = vec3(0.12, 0.80, 0.56);
    vec3 emeraldBot = vec3(0.05, 0.52, 0.40);
    vColor = mix(emeraldTop, emeraldBot, t) * 0.55 + vec3(0.02, 0.03, 0.025) * aTint;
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
    vec3 leafBase = isSepal ? vec3(0.12, 0.78, 0.48) : vec3(0.14, 0.78, 0.36);
    vec3 leafTip = isSepal ? vec3(0.26, 0.88, 0.60) : vec3(0.32, 0.90, 0.48);
    float leafGain = isSepal ? mix(0.55, 0.36, sOpen) : 0.62;
    vColor = mix(leafBase, leafTip, u) * leafGain + vec3(0.015, 0.03, 0.015) * aTint;
  }

  vec3 xAxis = normalize(du);
  vec3 rawZ = normalize(cross(du, dv));
  vec3 zAxis = normalize(rawZ - xAxis * dot(rawZ, xAxis));
  vec3 yAxis = normalize(cross(zAxis, xAxis));

  float breathePhase = uTime * 1.3 + aDelay * 6.28318 + aUV.x * 3.0;
  float breatheAmp = 0.025 * (0.25 + 0.75 * aUV.x);
  center += zAxis * (sin(breathePhase) * breatheAmp);

  float worldH = aSize.x;
  float worldW = aSize.x * aSize.y;
  vec3 worldPos = center + xAxis * (position.x * worldW) + yAxis * (position.y * worldH);

  vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
  vViewDist = -mvPos.z;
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

void main() {
  float alpha = texture2D(uAtlas, vUv).a;
  if (alpha < 0.03) discard;

  float distFade = 1.0 - smoothstep(22.0, 46.0, vViewDist) * 0.5;
  float closeBoost = mix(1.05, 0.92, smoothstep(1.5, 9.0, vViewDist));
  vec3 col = vColor * closeBoost * distFade;

  gl_FragColor = vec4(col * alpha, alpha * distFade);
}
`;
