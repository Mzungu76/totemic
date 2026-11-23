/**
 * Geometria del prisma esagonale. Un blocco ha sei facce laterali piane:
 * la faccia k ha normale all'angolo (k + rotazione)·60° e i vertici a ±30°.
 * La faccia 0 porta l'emblema animale. La rotazione del blocco è in "scatti"
 * (float durante le animazioni): angolo = scatti × 60° in senso orario.
 */
import { NUM_BLOCKS } from '../../domain/model/constants';
import type { Camera } from './cameraPresets';
import { affineFromCorners, cameraBasis, convexHull, dot, horizontalDir, project, type Projected, type Vec3 } from './projections';

/** Raggio circoscritto del blocco = lato della faccia. */
export const BLOCK_RADIUS = 100;
export const BLOCK_HEIGHT = 64;
export const BLOCK_GAP = 9;
export const BASE_RADIUS = 128;
export const BASE_HEIGHT = 52;
/** Unità locali delle facce per l'arte (larghezza 100). */
export const FACE_ART_W = 100;
export const FACE_ART_H = (100 * BLOCK_HEIGHT) / BLOCK_RADIUS;

/** Direzione della luce (dall'alto, davanti a sinistra). */
const LIGHT: Vec3 = normalize({ x: -0.45, y: 0.75, z: 0.6 });

export interface FaceGeometry {
  /** Indice della faccia nel blocco (0 = emblema). */
  faceIndex: number;
  points: Projected[];
  /** Matrice affine SVG per l'arte della faccia (unità FACE_ART_W × FACE_ART_H). */
  matrix: [number, number, number, number, number, number];
  depth: number;
  /** 0..1: quanto la faccia è illuminata. */
  light: number;
  /** Quanto la faccia è rivolta alla camera (0 = di taglio, 1 = frontale). */
  facing: number;
}

export interface CapGeometry {
  points: Projected[];
  /** Matrice affine per disegnare sul piano superiore in coordinate (x, z) del blocco ruotato. */
  matrix: [number, number, number, number, number, number];
  visible: boolean;
}

export interface PrismGeometry {
  faces: FaceGeometry[];
  cap: CapGeometry;
  hull: { x: number; y: number }[];
  center: { x: number; y: number };
  bottomY: number;
  topY: number;
}

/** Dimensioni della torre. LEGACY: prismi bassi e larghi delle schermate a pannelli; SLIM: totem scolpito, slanciato. */
export interface TotemDims {
  radius: number;
  height: number;
  gap: number;
  baseRadius: number;
  baseHeight: number;
}

export const LEGACY_DIMS: TotemDims = { radius: BLOCK_RADIUS, height: BLOCK_HEIGHT, gap: BLOCK_GAP, baseRadius: BASE_RADIUS, baseHeight: BASE_HEIGHT };
export const SLIM_DIMS: TotemDims = { radius: 40, height: 108, gap: 0, baseRadius: 60, baseHeight: 30 };

export function blockBaseYOf(d: TotemDims, stackIndex: number): number {
  return d.baseHeight + stackIndex * (d.height + d.gap) + d.gap;
}

export function totalHeightOf(d: TotemDims): number {
  return blockBaseYOf(d, NUM_BLOCKS - 1) + d.height;
}

export function blockBaseY(stackIndex: number): number {
  return BASE_HEIGHT + stackIndex * (BLOCK_HEIGHT + BLOCK_GAP) + BLOCK_GAP;
}

export function totalHeight(): number {
  return blockBaseY(NUM_BLOCKS - 1) + BLOCK_HEIGHT;
}

/**
 * Geometria proiettata di un prisma esagonale.
 * @param rotationSteps rotazione in scatti (orientamento, anche frazionario)
 */
export function prismGeometry(
  cam: Camera,
  rotationSteps: number,
  y0: number,
  height: number,
  radius: number,
  offset: { x: number; z: number } = { x: 0, z: 0 },
): PrismGeometry {
  const basis = cameraBasis(cam);
  const rotDeg = rotationSteps * 60;
  const vtx = (angleDeg: number, y: number): Vec3 => {
    const d = horizontalDir(angleDeg);
    return { x: d.x * radius + offset.x, y, z: d.z * radius + offset.z };
  };
  const faces: FaceGeometry[] = [];
  const all: Projected[] = [];
  for (let k = 0; k < 6; k++) {
    const theta = k * 60 + rotDeg;
    const n = horizontalDir(theta);
    const facing = dot(n, basis.toCamera);
    // Vertici visti dall'esterno: sinistra = θ+30°, destra = θ−30°.
    const tl = project(vtx(theta + 30, y0 + height), basis);
    const tr = project(vtx(theta - 30, y0 + height), basis);
    const br = project(vtx(theta - 30, y0), basis);
    const bl = project(vtx(theta + 30, y0), basis);
    all.push(tl, tr, br, bl);
    if (facing <= 1e-6) continue;
    faces.push({
      faceIndex: k,
      points: [tl, tr, br, bl],
      matrix: affineFromCorners(tl, tr, bl, FACE_ART_W, FACE_ART_H),
      depth: (tl.depth + tr.depth + br.depth + bl.depth) / 4,
      light: Math.max(0, dot(n, LIGHT)),
      facing: facing / Math.cos((cam.pitchDeg * Math.PI) / 180 || 0) || facing,
    });
  }
  faces.sort((a, b) => a.depth - b.depth);

  const capPts = [0, 1, 2, 3, 4, 5].map((i) => project(vtx(i * 60 + 30 + rotDeg, y0 + height), basis));
  // Piano superiore: origine al centro, asse u = direzione della faccia 0 ruotata di −90° (destra), asse v = verso la faccia 0.
  const c = project({ x: offset.x, y: y0 + height, z: offset.z }, basis);
  const fwd = horizontalDir(rotDeg);
  const rightDir = horizontalDir(rotDeg - 90);
  const pu = project({ x: offset.x + rightDir.x, y: y0 + height, z: offset.z + rightDir.z }, basis);
  const pv = project({ x: offset.x + fwd.x, y: y0 + height, z: offset.z + fwd.z }, basis);
  const cap: CapGeometry = {
    points: capPts,
    matrix: [pu.x - c.x, pu.y - c.y, pv.x - c.x, pv.y - c.y, c.x, c.y],
    visible: basis.toCamera.y > 1e-6,
  };

  const hull = convexHull([...all, ...capPts]);
  return {
    faces,
    cap,
    hull,
    center: project({ x: offset.x, y: y0 + height / 2, z: offset.z }, basis),
    bottomY: Math.max(...all.map((p) => p.y)),
    topY: Math.min(...[...all, ...capPts].map((p) => p.y)),
  };
}

/** Lati laterali visibili e loro indici: utile per i test di coerenza tra viste. */
export function visibleFaceIndices(cam: Camera, rotationSteps: number): number[] {
  return prismGeometry(cam, rotationSteps, 0, BLOCK_HEIGHT, BLOCK_RADIUS).faces.map((f) => f.faceIndex);
}

/** La faccia più rivolta alla camera (quella "frontale" in questa vista). */
export function frontmostFace(cam: Camera, rotationSteps: number): number {
  const g = prismGeometry(cam, rotationSteps, 0, BLOCK_HEIGHT, BLOCK_RADIUS);
  return g.faces.reduce((best, f) => (f.facing > best.facing ? f : best)).faceIndex;
}

export function pointsAttr(points: { x: number; y: number }[]): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}
