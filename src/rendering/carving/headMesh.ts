/**
 * Teste scolpite: ogni blocco è una maglia 3D esagonale a facce piane (flat shading), non una
 * scatola con un volto stampato. La testa nasce da un guscio esagonale a 9 anelli; un campo di
 * rilievi (bozze) spinge in fuori o incava le facce per formare becco, muso, arcate, guance…
 * Le sfaccettature dell'esagono restano visibili: i bordi netti seguono gli spigoli dell'esagono
 * e i rilievi dividono le facce in piani.
 *
 * Coordinate locali: x destra, y alto (0 = base del blocco), z fuori dalla faccia 0.
 * L'angolo φ si misura da +z verso +x, in gradi.
 */
import type { AnimalId, BlockPalette } from '../../domain/model/types';
import { shade } from '../components/color';
import type { Vec3 } from '../geometry/projections';
import { v, type Poly3 } from './solids';

export const HEAD_R = 40;
export const HEAD_H = 108;
export const HEAD_A = HEAD_R * Math.cos(Math.PI / 6);
const RINGS = 9;
/** Profilo radiale: la testa si stringe in alto e in basso (spigoli smussati). */
const RHO = [0.88, 0.97, 1, 1, 1, 1, 1, 0.97, 0.9];
const DEG = Math.PI / 180;

export interface Bump {
  phi: number;
  v: number;
  rphi: number;
  rv: number;
  h: number;
  color?: string;
}

const sym = (b: Bump): Bump[] => [b, { ...b, phi: -b.phi }];

interface Pt {
  x: number;
  z: number;
  nx: number;
  nz: number;
  phi: number;
}

/** Contorno esagonale con la faccia frontale in 4 segmenti e le altre in 2. */
function outline(): Pt[] {
  const vert = (k: number) => {
    const p = (k * 60 + 30) * DEG;
    return { x: HEAD_R * Math.sin(p), z: HEAD_R * Math.cos(p) };
  };
  const faceN = (f: number) => ({ x: Math.sin(f * 60 * DEG), z: Math.cos(f * 60 * DEG) });
  const pts: Pt[] = [];
  for (let f = 0; f < 6; f++) {
    const a = vert(f - 1);
    const b = vert(f);
    const n = f === 0 ? 6 : 2;
    for (let i = 0; i < n; i++) {
      const s = i / n;
      const x = a.x + (b.x - a.x) * s;
      const z = a.z + (b.z - a.z) * s;
      let nx = faceN(f).x;
      let nz = faceN(f).z;
      if (i === 0) {
        const pn = faceN(f - 1);
        nx = (nx + pn.x) / 2;
        nz = (nz + pn.z) / 2;
        const l = Math.hypot(nx, nz);
        nx /= l;
        nz /= l;
      }
      pts.push({ x, z, nx, nz, phi: Math.atan2(x, z) / DEG });
    }
  }
  return pts;
}

const OUTLINE = outline();

function wrap(a: number): number {
  return ((((a + 180) % 360) + 360) % 360) - 180;
}

export function field(bumps: readonly Bump[], phi: number, vv: number): { d: number; color?: string } {
  let d = 0;
  let best = 0.1;
  let color: string | undefined;
  for (const b of bumps) {
    const dp = wrap(phi - b.phi);
    const w = 1 - (dp / b.rphi) ** 2 - ((vv - b.v) / b.rv) ** 2;
    if (w <= 0) continue;
    d += b.h * w;
    if (b.color && w > best) {
      best = w;
      color = b.color;
    }
  }
  return { d, color };
}

export interface HeadSpec {
  bumps: Bump[];
  /** Colore dei piani non toccati dai rilievi. */
  base: string;
  /** Colore delle fasce e dei motivi sulle facce senza volto. */
  band: string;
  band2: string;
  /** Colore del piano superiore. */
  top: string;
}

const CREAM = '#F4E3C1';
const GOLD = '#F6C445';
const DARK = '#3a2412';
const INK = '#1d130d';

function specFor(animal: AnimalId, pal: BlockPalette): HeadSpec {
  switch (animal) {
    case 'eagle':
      return {
        base: pal.body,
        band: pal.accent,
        band2: pal.trim,
        top: shade(pal.body, 1.15),
        bumps: [
          { phi: 0, v: 0.36, rphi: 38, rv: 0.3, h: 24, color: GOLD },
          { phi: 0, v: 0.16, rphi: 22, rv: 0.12, h: 5, color: GOLD },
          ...sym({ phi: 27, v: 0.67, rphi: 26, rv: 0.11, h: 8, color: DARK }),
          ...sym({ phi: 27, v: 0.5, rphi: 17, rv: 0.13, h: -5, color: CREAM }),
          ...sym({ phi: 52, v: 0.34, rphi: 20, rv: 0.2, h: 6, color: pal.trim }),
          { phi: 0, v: 0.86, rphi: 24, rv: 0.1, h: 7, color: pal.accent },
          ...sym({ phi: 20, v: 0.9, rphi: 16, rv: 0.07, h: 5, color: pal.accent }),
        ],
      };
    case 'wolf':
      return {
        base: pal.body,
        band: pal.accent,
        band2: pal.trim,
        top: shade(pal.body, 1.15),
        bumps: [
          { phi: 0, v: 0.3, rphi: 36, rv: 0.26, h: 26, color: CREAM },
          { phi: 0, v: 0.2, rphi: 12, rv: 0.08, h: 6, color: INK },
          ...sym({ phi: 27, v: 0.64, rphi: 26, rv: 0.1, h: 7, color: DARK }),
          ...sym({ phi: 27, v: 0.5, rphi: 17, rv: 0.12, h: -5, color: '#F6C445' }),
          ...sym({ phi: 50, v: 0.36, rphi: 22, rv: 0.22, h: 7, color: CREAM }),
          { phi: 0, v: 0.82, rphi: 12, rv: 0.1, h: 5, color: pal.trim },
        ],
      };
    case 'bear':
      return {
        base: pal.body,
        band: pal.accent,
        band2: pal.trim,
        top: shade(pal.body, 1.15),
        bumps: [
          { phi: 0, v: 0.34, rphi: 42, rv: 0.3, h: 17, color: '#E9B98A' },
          { phi: 0, v: 0.4, rphi: 14, rv: 0.1, h: 6, color: INK },
          ...sym({ phi: 29, v: 0.66, rphi: 22, rv: 0.09, h: 5, color: DARK }),
          ...sym({ phi: 52, v: 0.4, rphi: 22, rv: 0.2, h: 7, color: pal.accent }),
          { phi: 0, v: 0.86, rphi: 26, rv: 0.1, h: 5, color: pal.accent },
        ],
      };
    case 'owl':
      return {
        base: pal.body,
        band: pal.accent,
        band2: pal.trim,
        top: shade(pal.body, 1.12),
        bumps: [
          { phi: 0, v: 0.42, rphi: 16, rv: 0.2, h: 14, color: GOLD },
          ...sym({ phi: 27, v: 0.56, rphi: 25, rv: 0.25, h: 7, color: '#F4D98A' }),
          ...sym({ phi: 28, v: 0.78, rphi: 26, rv: 0.1, h: 8, color: DARK }),
          { phi: 0, v: 0.1, rphi: 26, rv: 0.12, h: 4, color: pal.trim },
        ],
      };
    case 'bison':
      return {
        base: pal.body,
        band: pal.accent,
        band2: pal.trim,
        top: shade(pal.body, 1.15),
        bumps: [
          { phi: 0, v: 0.28, rphi: 46, rv: 0.28, h: 16, color: '#3E7F86' },
          ...sym({ phi: 27, v: 0.6, rphi: 28, rv: 0.12, h: 9, color: DARK }),
          { phi: 0, v: 0.84, rphi: 34, rv: 0.12, h: 7, color: CREAM },
          ...sym({ phi: 52, v: 0.4, rphi: 22, rv: 0.2, h: 6, color: pal.accent }),
        ],
      };
    case 'puma':
      return {
        base: pal.body,
        band: pal.accent,
        band2: pal.trim,
        top: shade(pal.body, 1.15),
        bumps: [
          { phi: 0, v: 0.32, rphi: 32, rv: 0.25, h: 19, color: CREAM },
          { phi: 0, v: 0.26, rphi: 11, rv: 0.08, h: 5, color: '#E8573F' },
          ...sym({ phi: 27, v: 0.62, rphi: 24, rv: 0.09, h: 6, color: DARK }),
          ...sym({ phi: 27, v: 0.5, rphi: 15, rv: 0.1, h: -4, color: '#B9D36B' }),
          ...sym({ phi: 40, v: 0.3, rphi: 6, rv: 0.2, h: -3, color: '#7a3a1a' }),
          { phi: 0, v: 0.86, rphi: 14, rv: 0.1, h: 5, color: pal.accent },
        ],
      };
  }
}

/** Fasce e motivi sulle facce senza volto: righe di faccette colorate, in stile intagliato. */
function sideColor(spec: HeadSpec, face: number, ring: number): string {
  if (ring === 0 || ring === 7) return shade(spec.base, 0.74);
  if (ring === 3 || ring === 4) return face % 2 === 0 ? spec.band : spec.band2;
  if (ring === 1 || ring === 6) return shade(spec.base, 0.9);
  return shade(spec.base, face % 2 ? 0.96 : 1.06);
}

function orient(pts: Vec3[], fill: string, up = false): Poly3 {
  const c = pts.reduce((a, p) => v(a.x + p.x, a.y + p.y, a.z + p.z), v(0, 0, 0));
  const cx = c.x / pts.length;
  const cz = c.z / pts.length;
  let n: Vec3;
  if (up) n = v(0, 1, 0);
  else {
    const d1 = v(pts[2].x - pts[0].x, pts[2].y - pts[0].y, pts[2].z - pts[0].z);
    const d2 = v(pts[3].x - pts[1].x, pts[3].y - pts[1].y, pts[3].z - pts[1].z);
    n = v(d1.y * d2.z - d1.z * d2.y, d1.z * d2.x - d1.x * d2.z, d1.x * d2.y - d1.y * d2.x);
    const l = Math.hypot(n.x, n.y, n.z) || 1;
    n = v(n.x / l, n.y / l, n.z / l);
    if (n.x * cx + n.z * cz < 0) n = v(-n.x, -n.y, -n.z);
  }
  return { pts, n, fill, soft: true };
}

const cache = new Map<AnimalId, Poly3[]>();

/** Maglia scolpita di una testa (corpo del blocco, piano superiore incluso). */
export function headMesh(animal: AnimalId, pal: BlockPalette): Poly3[] {
  const hit = cache.get(animal);
  if (hit) return hit;
  const spec = specFor(animal, pal);
  const K = OUTLINE.length;
  const grid: Vec3[][] = [];
  for (let j = 0; j < RINGS; j++) {
    const vv = j / (RINGS - 1);
    const y = vv * HEAD_H;
    const ring: Vec3[] = [];
    for (let k = 0; k < K; k++) {
      const p = OUTLINE[k];
      const { d } = field(spec.bumps, p.phi, vv);
      ring.push(v(p.x * RHO[j] + p.nx * d, y, p.z * RHO[j] + p.nz * d));
    }
    grid.push(ring);
  }
  const polys: Poly3[] = [];
  for (let j = 0; j < RINGS - 1; j++) {
    for (let k = 0; k < K; k++) {
      const k2 = (k + 1) % K;
      const quad = [grid[j][k], grid[j][k2], grid[j + 1][k2], grid[j + 1][k]];
      const phiMid = Math.atan2((OUTLINE[k].x + OUTLINE[k2].x) / 2, (OUTLINE[k].z + OUTLINE[k2].z) / 2) / DEG;
      const vMid = (j + 0.5) / (RINGS - 1);
      const f = field(spec.bumps, phiMid, vMid);
      const face = Math.floor(((phiMid + 360 + 30) % 360) / 60);
      polys.push(orient(quad, f.color ?? sideColor(spec, face, j), false));
    }
  }
  // piano superiore con segno che indica il lato del volto
  const top = grid[RINGS - 1].map((p) => v(p.x, p.y, p.z));
  polys.push(orient(top, spec.top, true));
  polys.push({ pts: [v(-9, HEAD_H + 0.4, HEAD_A * 0.84), v(9, HEAD_H + 0.4, HEAD_A * 0.84), v(0, HEAD_H + 0.4, HEAD_A * 0.34)], n: v(0, 1, 0), fill: GOLD, soft: true });
  cache.set(animal, polys);
  return polys;
}
