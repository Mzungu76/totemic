/**
 * Solidi per l'intaglio del totem. Ogni parte sporgente (becco, muso, ala, corno…) è un
 * insieme di poligoni 3D nel sistema locale del blocco:
 *   x = destra guardando la faccia, y = in alto (0 = base del blocco), z = fuori dalla faccia 0.
 * I poligoni sono ruotati con il blocco (scatti di 60°) e proiettati con la STESSA camera
 * della torre, quindi ruotando il piatto o il blocco le sporgenze girano davvero.
 * Il disegno resta 2.5D: poligoni SVG con contorno nero spesso e ombreggiatura a tinte piatte.
 */
import type { CameraBasis, Vec3 } from '../geometry/projections';
import { dot as vdot, project } from '../geometry/projections';
import { shade } from '../components/color';

export interface Poly3 {
  pts: Vec3[];
  /** Normale uscente, nel sistema locale. */
  n: Vec3;
  fill: string;
  /** Maglia scolpita: bordi sottili del colore della faccia. Altrimenti contorno nero spesso (parti sporgenti). */
  soft?: boolean;
}

export const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
const add = (a: Vec3, b: Vec3): Vec3 => v(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a: Vec3, b: Vec3): Vec3 => v(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a: Vec3, k: number): Vec3 => v(a.x * k, a.y * k, a.z * k);
const cross = (a: Vec3, b: Vec3): Vec3 => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const len = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
const norm = (a: Vec3): Vec3 => {
  const l = len(a) || 1;
  return v(a.x / l, a.y / l, a.z / l);
};
const centroid = (pts: Vec3[]): Vec3 => mul(pts.reduce(add, v(0, 0, 0)), 1 / pts.length);

/** Costruisce i poligoni di un solido convesso orientando le normali verso l'esterno. */
export function solid(faces: Vec3[][], fill: string | ((i: number) => string)): Poly3[] {
  const c = centroid(faces.flat());
  const out: Poly3[] = [];
  faces.forEach((f, i) => {
    let n = cross(sub(f[1], f[0]), sub(f[2], f[0]));
    if (len(n) < 1e-6) return;
    n = norm(n);
    if (vdot(n, sub(centroid(f), c)) < 0) n = mul(n, -1);
    out.push({ pts: f, n, fill: typeof fill === 'string' ? fill : fill(i) });
  });
  return out;
}

/** Trave rastremata da `root` a `tip` (larghezza w, spessore t a ciascun estremo). */
export function beam(root: Vec3, tip: Vec3, w0: number, w1: number, t0: number, t1: number, fill: string, upHint: Vec3 = v(0, 1, 0)): Poly3[] {
  const dir = norm(sub(tip, root));
  let side = cross(upHint, dir);
  if (len(side) < 0.2) side = cross(v(1, 0, 0), dir);
  side = norm(side);
  const up = norm(cross(dir, side));
  const ring = (c: Vec3, w: number, t: number): Vec3[] => [
    add(add(c, mul(side, w / 2)), mul(up, t / 2)),
    add(add(c, mul(side, -w / 2)), mul(up, t / 2)),
    add(add(c, mul(side, -w / 2)), mul(up, -t / 2)),
    add(add(c, mul(side, w / 2)), mul(up, -t / 2)),
  ];
  const r = ring(root, w0, t0);
  const t = ring(tip, w1, t1);
  return solid(
    [
      r,
      [t[3], t[2], t[1], t[0]],
      [r[0], r[1], t[1], t[0]],
      [r[1], r[2], t[2], t[1]],
      [r[2], r[3], t[3], t[2]],
      [r[3], r[0], t[0], t[3]],
    ],
    fill,
  );
}

export function pyramid(base: Vec3[], apex: Vec3, fill: string): Poly3[] {
  const faces: Vec3[][] = [base];
  for (let i = 0; i < base.length; i++) faces.push([base[i], base[(i + 1) % base.length], apex]);
  return solid(faces, fill);
}

/** Disco/ottagono sporgente dalla faccia (asse z). */
export function discZ(cx: number, cy: number, r: number, z0: number, z1: number, fill: string, n = 8): Poly3[] {
  const ring = (z: number) => Array.from({ length: n }, (_, i) => v(cx + Math.cos((i / n) * Math.PI * 2 + Math.PI / n) * r, cy + Math.sin((i / n) * Math.PI * 2 + Math.PI / n) * r, z));
  const a = ring(z0);
  const b = ring(z1);
  const faces: Vec3[][] = [a, [...b].reverse()];
  for (let i = 0; i < n; i++) faces.push([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]);
  return solid(faces, fill);
}

export const INK = '#1d130d';
export const LIGHT = norm(v(-0.45, 0.75, 0.6));

export interface DrawnPoly {
  depth: number;
  points: string;
  fill: string;
  soft: boolean;
}

/**
 * Proietta i poligoni di un blocco ruotato di `theta` (radianti, senso orario) e alzato di `y0`.
 * Scarta le facce rivolte altrove, ombreggia con la luce e restituisce i poligoni con la profondità.
 */
export function drawPolys(polys: readonly Poly3[], theta: number, y0: number, basis: CameraBasis): DrawnPoly[] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const out: DrawnPoly[] = [];
  for (const p of polys) {
    const nx = p.n.x * c - p.n.z * s;
    const nz = p.n.x * s + p.n.z * c;
    const nW = v(nx, p.n.y, nz);
    if (vdot(nW, basis.toCamera) <= 0.02) continue;
    let depth = 0;
    const pts = p.pts.map((q) => {
      const w = v(q.x * c - q.z * s, q.y + y0, q.x * s + q.z * c);
      const pr = project(w, basis);
      depth += pr.depth;
      return `${pr.x.toFixed(1)},${pr.y.toFixed(1)}`;
    });
    const light = Math.max(0, vdot(nW, LIGHT));
    out.push({ depth: depth / p.pts.length, points: pts.join(' '), fill: shade(p.fill, 0.5 + 0.7 * light), soft: !!p.soft });
  }
  return out;
}
