export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const scale = (v, amount) => v.map(n => n * amount);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = v => Math.hypot(...v);
export const distance = (a, b) => length(sub(a, b));
export const normalize = v => scale(v, 1 / (length(v) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

// North is -Z, east is +X, up is +Y. Positive pitch climbs; positive roll banks right.
export function axes(yaw = 0, pitch = 0, roll = 0) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const flatRight = [cy, 0, sy], flatUp = [-sy * sp, cp, cy * sp];
  return {
    forward: [sy * cp, sp, -cy * cp],
    right: sub(scale(flatRight, cr), scale(flatUp, sr)),
    up: add(scale(flatRight, sr), scale(flatUp, cr)),
  };
}

export function identity() {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}

export function transform(position = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, size = 1) {
  const { right, up, forward } = axes(yaw, pitch, roll);
  const s = typeof size === 'number' ? [size, size, size] : size;
  return new Float32Array([
    ...scale(right, s[0]), 0, ...scale(up, s[1]), 0,
    ...scale(forward, -s[2]), 0, ...position, 1,
  ]);
}

export function multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < 4; k++) out[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
    }
  }
  return out;
}

export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

export function lookAt(eye, target, up = [0, 1, 0]) {
  const z = normalize(sub(eye, target)), x = normalize(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

export function project(point, matrix, width, height) {
  const [x, y, z] = point;
  const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  const nx = (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) / (w || 1e-8);
  const ny = (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) / (w || 1e-8);
  return { x: (nx * 0.5 + 0.5) * width, y: (0.5 - ny * 0.5) * height, front: w > 0, nx, ny };
}

export function segmentSphere(start, end, center, radius) {
  const segment = sub(end, start), toward = sub(center, start);
  const t = clamp(dot(toward, segment) / (dot(segment, segment) || 1), 0, 1);
  return distance(add(start, scale(segment, t)), center) <= radius;
}
