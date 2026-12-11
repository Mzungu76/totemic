/**
 * Balzo: l'animale di terra salta sopra la testa con cui si scambia (la stessa posa per il disegno della testa e per gli effetti).
 * Un solo scheletro per tutti: si abbassa, salta di lato scavalcando il vicino, atterra con una compressione. Il vicino si schiaccia
 * un attimo, viene spinto di lato e scivola nel posto lasciato libero. Cambiano solo i numeri: il Lupo è agile (due ombre dietro),
 * il Bisonte pesante (anello e scossa), il Puma elegante (arco largo, si allunga, alone dorato), l'Orso si rizza e piomba (scossa, sassi).
 * Tutto è calcolato dal tempo trascorso; l'ampiezza è piccola (circa un quarto di testa) per non coprire il totem.
 */
export type Hopper = 'wolf' | 'bison' | 'puma' | 'bear';
export const HOPPERS: readonly Hopper[] = ['wolf', 'bison', 'puma', 'bear'];
export const isHopper = (a: string): a is Hopper => (HOPPERS as readonly string[]).includes(a);

/** Passo tra due teste e larghezza di una testa, in pixel del disegno di riferimento (le misure dei parametri sono in questi pixel). */
const PITCH = 84.5;
const TILE = 150;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const eSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const eCubic = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const eSlam = (x: number) => x ** 2.1;

interface Species {
  /** Durata del salto (ms) e momenti di stacco e di atterraggio, in frazione. */
  ms: number;
  a: number;
  l: number;
  /** Compressione alla partenza, quanto si rizza (Orso), arco in px, spostamento di lato in px, inclinazione in gradi, allungamento. */
  sq: number;
  rear: number;
  arc: number;
  side: number;
  tilt: number;
  stretch: number;
  /** Compressione all'atterraggio. */
  land: number;
  ease: (x: number) => number;
  /** Vicino: spinta di lato in px, quanto si schiaccia, rimbalzo in px. */
  shove: number;
  nsq: number;
  nbump: number;
  /** Ombre dietro la testa in volo: ritardo (ms). */
  ghost: readonly number[];
  /** Scossa dello schermo all'atterraggio (px). */
  shake: number;
  /** Effetti all'atterraggio. */
  ring: number;
  dust: { n: number; size: number; spread: number; up: number };
  stones: number;
  glow: boolean;
}
const SPECIES: Record<Hopper, Species> = {
  wolf: { ms: 620, a: 0.18, l: 0.78, sq: 0.1, rear: 0, arc: 28, side: 18, tilt: 8, stretch: 0.08, land: 0.09, ease: eCubic, shove: 8, nsq: 0.1, nbump: 2, ghost: [45, 90], shake: 0, ring: 0, dust: { n: 3, size: 26, spread: 26, up: 10 }, stones: 0, glow: false },
  bison: { ms: 900, a: 0.3, l: 0.74, sq: 0.16, rear: 0, arc: 14, side: 10, tilt: 3, stretch: 0.02, land: 0.24, ease: eSlam, shove: 16, nsq: 0.18, nbump: 5, ghost: [], shake: 3, ring: 120, dust: { n: 5, size: 44, spread: 52, up: 18 }, stones: 0, glow: false },
  puma: { ms: 800, a: 0.22, l: 0.8, sq: 0.12, rear: 0, arc: 22, side: 24, tilt: 10, stretch: 0.15, land: 0.07, ease: eSine, shove: 10, nsq: 0.08, nbump: 1, ghost: [55, 110], shake: 0, ring: 0, dust: { n: 2, size: 28, spread: 20, up: 8 }, stones: 0, glow: true },
  bear: { ms: 950, a: 0.32, l: 0.76, sq: 0, rear: 0.12, arc: 10, side: 8, tilt: 3, stretch: 0, land: 0.28, ease: eSlam, shove: 14, nsq: 0.16, nbump: 5, ghost: [], shake: 3.5, ring: 110, dust: { n: 6, size: 40, spread: 56, up: 18 }, stones: 4, glow: false },
};

/** Durata del salto (ms). */
export const balzoMs = (a: Hopper): number => SPECIES[a].ms;
/** Quanto durano gli effetti in tutto (il salto più la coda dell'atterraggio). */
export const balzoFxMs = (a: Hopper): number => SPECIES[a].ms + 800;
/** Momento dell'atterraggio (ms dalla partenza). */
export const balzoLandMs = (a: Hopper): number => SPECIES[a].ms * SPECIES[a].l;
export const balzoSpecies = (a: Hopper): Readonly<Species> => SPECIES[a];
/** Misure di riferimento (px) che servono agli effetti per riportare i parametri alla scena. */
export const BALZO_TILE = TILE;

export interface HopPose {
  /** Posizione nella pila (frazionaria: 0 = base). */
  idx: number;
  /** Scostamento orizzontale in larghezze di una testa (+ = destra). */
  x: number;
  /** Inclinazione (radianti, + = orario). */
  tilt: number;
  /** Schiacciamento (attorno ai piedi della testa). */
  sx: number;
  sy: number;
  /** La testa in salto si disegna sopra alle altre. */
  top?: boolean;
  /** Ombre che la seguono. */
  ghosts?: { pose: HopPose; a: number }[];
}
export interface BalzoPoses {
  jumper: HopPose;
  neighbor: HopPose;
}

interface Leg {
  jf: number;
  arc: number;
  side: number;
  rot: number;
  sx: number;
  sy: number;
  nf: number;
  nsh: number;
  nsy: number;
  nb: number;
  fly: boolean;
}
function leg(p: Species, u: number): Leg {
  const r: Leg = { jf: 0, arc: 0, side: 0, rot: 0, sx: 1, sy: 1, nf: 0, nsh: 0, nsy: 1, nb: 0, fly: false };
  if (u <= 0) return r;
  if (u >= 1) return { ...r, jf: 1, nf: 1 };
  if (u < p.a) {
    // si abbassa (o, l'Orso, si rizza)
    const s = Math.sin((Math.PI / 2) * (u / p.a));
    if (p.rear) {
      r.sy = 1 + p.rear * s;
      r.sx = 1 - p.rear * 0.35 * s;
      r.rot = -p.tilt * s * 0.6;
    } else {
      r.sy = 1 - p.sq * s;
      r.sx = 1 + p.sq * 0.55 * s;
    }
  } else if (u < p.l) {
    const v = (u - p.a) / (p.l - p.a);
    const sq = p.rear ? -p.rear * (1 - v) ** 2 : p.sq * (1 - v) ** 2;
    const st = p.stretch * Math.sin(Math.PI * v);
    r.fly = true;
    r.jf = p.ease(v);
    r.arc = p.arc * 4 * v * (1 - v);
    r.side = p.side * Math.sin(Math.PI * v);
    r.rot = -p.tilt * Math.sin(2 * Math.PI * v);
    r.sy = 1 - sq + st;
    r.sx = 1 + sq * 0.55 - st * 0.5;
    const nv = clamp01((v - 0.12) / 0.76);
    r.nf = eCubic(nv);
    r.nsh = -p.shove * Math.sin(Math.PI * nv);
    r.nsy = 1 - p.nsq * Math.sin(Math.PI * nv);
  } else {
    // atterra: compressione che si assesta, il vicino rimbalza appena
    const w = (u - p.l) / (1 - p.l);
    const s = p.land * (1 - w) * Math.sin(Math.PI * w);
    r.jf = 1;
    r.nf = 1;
    r.sy = 1 - s;
    r.sx = 1 + s * 0.6;
    r.nb = p.nbump * Math.exp(-4 * w) * Math.sin(2 * Math.PI * w * 1.5);
    r.nsy = 1 - p.nsq * 0.5 * Math.exp(-5 * w);
  }
  return r;
}

const deg = Math.PI / 180;
/**
 * Le pose dei due animali che si scambiano `ageMs` dopo la partenza: `from` è il posto da cui parte chi salta, `to` quello dove
 * atterra (il vicino fa il percorso inverso). Null a salto finito.
 */
export function balzoPoses(animal: Hopper, from: number, to: number, ageMs: number): BalzoPoses | null {
  const p = SPECIES[animal];
  if (ageMs < 0 || ageMs >= p.ms) return null;
  const dir = to - from;
  const jump = (l: Leg): HopPose => ({ idx: from + dir * l.jf + l.arc / PITCH, x: l.side / TILE, tilt: l.rot * deg, sx: l.sx, sy: l.sy });
  const l = leg(p, ageMs / p.ms);
  const jumper = jump(l);
  jumper.top = l.fly && ageMs / p.ms < p.l;
  const ghosts: { pose: HopPose; a: number }[] = [];
  p.ghost.forEach((lag, i) => {
    const g = leg(p, (ageMs - lag) / p.ms);
    if (ageMs - lag > 0 && g.fly && (ageMs - lag) / p.ms < p.l) ghosts.push({ pose: jump(g), a: 0.34 * (1 - i * 0.35) });
  });
  if (ghosts.length) jumper.ghosts = ghosts;
  const neighbor: HopPose = { idx: to - dir * l.nf + l.nb / PITCH, x: l.nsh / TILE, tilt: 0, sx: 1, sy: l.nsy };
  return { jumper, neighbor };
}

/** Scossa dello schermo (px) all'atterraggio, che si smorza in 0,4 s. */
export function balzoShake(animal: Hopper, ageMs: number): number {
  const p = SPECIES[animal];
  const q = (ageMs - p.ms * p.l) / 420;
  return p.shake > 0 && q > 0 && q < 1 ? p.shake * Math.exp(-5 * q) : 0;
}
