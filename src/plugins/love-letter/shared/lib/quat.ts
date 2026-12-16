// keep in sync with QUAT_GLSL below

export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function basisToQuat(xAxis: Vec3, yAxis: Vec3, zAxis: Vec3): Quat {
  // Columns are xAxis, yAxis, zAxis => m[row][col]
  const m00 = xAxis[0];
  const m10 = xAxis[1];
  const m20 = xAxis[2];
  const m01 = yAxis[0];
  const m11 = yAxis[1];
  const m21 = yAxis[2];
  const m02 = zAxis[0];
  const m12 = zAxis[1];
  const m22 = zAxis[2];

  const trace = m00 + m11 + m22;
  let qx: number;
  let qy: number;
  let qz: number;
  let qw: number;

  if (trace > 0.0) {
    const s = Math.sqrt(trace + 1.0) * 2.0;
    qw = 0.25 * s;
    qx = (m21 - m12) / s;
    qy = (m02 - m20) / s;
    qz = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1.0 + m00 - m11 - m22) * 2.0;
    qw = (m21 - m12) / s;
    qx = 0.25 * s;
    qy = (m01 + m10) / s;
    qz = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1.0 + m11 - m00 - m22) * 2.0;
    qw = (m02 - m20) / s;
    qx = (m01 + m10) / s;
    qy = 0.25 * s;
    qz = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1.0 + m22 - m00 - m11) * 2.0;
    qw = (m10 - m01) / s;
    qx = (m02 + m20) / s;
    qy = (m12 + m21) / s;
    qz = 0.25 * s;
  }

  const len = Math.hypot(qx, qy, qz, qw);
  return [qx / len, qy / len, qz / len, qw / len];
}

export function nlerpQuat(a: Quat, b: Quat, t: number): Quat {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = dot < 0.0 ? -1.0 : 1.0;
  const x = mix(a[0], b[0] * sign, t);
  const y = mix(a[1], b[1] * sign, t);
  const z = mix(a[2], b[2] * sign, t);
  const w = mix(a[3], b[3] * sign, t);
  const len = Math.hypot(x, y, z, w);
  return [x / len, y / len, z / len, w / len];
}

export const QUAT_GLSL = `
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
`;
