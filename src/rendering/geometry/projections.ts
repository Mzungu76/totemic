import type { Camera } from './cameraPresets';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Projected {
  x: number;
  y: number;
  depth: number;
}

const DEG = Math.PI / 180;

/**
 * Direzione orizzontale per un angolo misurato in senso orario dal fronte (+z),
 * vista dall'alto: 0° → +z (fronte), 90° → −x (sinistra di chi guarda il fronte).
 */
export function horizontalDir(angleDeg: number): Vec3 {
  const a = angleDeg * DEG;
  return { x: -Math.sin(a), y: 0, z: Math.cos(a) };
}

export interface CameraBasis {
  right: Vec3;
  up: Vec3;
  /** Verso la camera: un punto con dot maggiore è più vicino. */
  toCamera: Vec3;
}

export function cameraBasis(cam: Camera): CameraBasis {
  const yaw = cam.yawDeg * DEG;
  const pitch = cam.pitchDeg * DEG;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return {
    toCamera: { x: -Math.sin(yaw) * cp, y: sp, z: Math.cos(yaw) * cp },
    right: { x: Math.cos(yaw), y: 0, z: Math.sin(yaw) },
    up: { x: Math.sin(yaw) * sp, y: cp, z: -Math.cos(yaw) * sp },
  };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/** Proiezione ortografica: coordinate schermo SVG (y verso il basso). */
export function project(p: Vec3, basis: CameraBasis): Projected {
  return { x: dot(p, basis.right), y: -dot(p, basis.up), depth: dot(p, basis.toCamera) };
}

/** Matrice affine SVG che porta il rettangolo locale [0,w]×[0,h] sul parallelogramma A,B,D proiettato. */
export function affineFromCorners(
  a: Projected,
  b: Projected,
  d: Projected,
  w: number,
  h: number,
): [number, number, number, number, number, number] {
  return [(b.x - a.x) / w, (b.y - a.y) / w, (d.x - a.x) / h, (d.y - a.y) / h, a.x, a.y];
}

export function convexHull(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const pts = [...points].sort((p, q) => p.x - q.x || p.y - q.y);
  if (pts.length < 3) return pts;
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: { x: number; y: number }[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: { x: number; y: number }[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}
