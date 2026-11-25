/**
 * Il mondo dell'accampamento (dati e proiezione), indipendente da come lo si disegna.
 *
 * Mondo: totem nell'origine, y in alto, la camera sta sull'asse +z (davanti) a distanza CAM_D e altezza CAM_H. Il fuoco è a
 * z = +FIRE_Z, davanti al totem. La rotazione del paesaggio `yawDeg` usa la convenzione x' = x·cos + z·sin.
 */
/** Focale (unità schermo): con F = CAM_D il totem sull'asse ha scala 1. */
export const F = 560;
export const CAM_D = 560;
/** Altezza dell'occhio: l'orizzonte taglia il totem all'altezza del secondo blocco. */
export const CAM_H = 141;
export const NEAR = 30;
/** Raggio del campo: sul bordo crescono i pini. */
export const RIM = 620;
export const FIRE_Z = 140;
/** Gradi per tocco di freccia. */
export const CAMP_STEP_DEG = 60;

// ── proiezione ──────────────────────────────────────────────────────────────

export interface V3 {
  x: number;
  y: number;
  z: number;
}
export interface Pt {
  x: number;
  y: number;
  depth: number;
  /** Scala alla profondità del punto (1 = asse del totem). */
  s: number;
}

export function makeView(yawDeg: number) {
  const psi = (yawDeg * Math.PI) / 180;
  const c = Math.cos(psi);
  const sn = Math.sin(psi);
  const toCam = (p: V3) => ({ x: p.x * c + p.z * sn, y: p.y - CAM_H, depth: CAM_D - (-p.x * sn + p.z * c) });
  const fromCam = (q: { x: number; y: number; depth: number }): Pt => {
    const s = F / q.depth;
    return { x: q.x * s, y: -q.y * s, depth: q.depth, s };
  };
  const project = (p: V3): Pt => fromCam(toCam(p));
  /** Poligono sul terreno: ritaglio sul piano vicino (Sutherland–Hodgman) e proiezione; restituisce i punti sullo schermo. */
  const projectPolyPts = (pts: V3[]): { x: number; y: number }[] | null => {
    const q = pts.map(toCam);
    const out: { x: number; y: number; depth: number }[] = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i];
      const b = q[(i + 1) % q.length];
      const ina = a.depth >= NEAR;
      const inb = b.depth >= NEAR;
      if (ina) out.push(a);
      if (ina !== inb) {
        const t = (NEAR - a.depth) / (b.depth - a.depth);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, depth: NEAR });
      }
    }
    if (out.length < 3) return null;
    return out.map(fromCam);
  };
  return { psi, project, projectPolyPts, toCam };
}

export type View = ReturnType<typeof makeView>;

export const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ── contenuto del mondo (deterministico) ───────────────────────────────────

export function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Patch {
  pts: V3[];
  fill: string;
  opacity: number;
}
export interface Prop {
  name: string;
  x: number;
  z: number;
  h: number;
  rim?: boolean;
}
export interface Tent {
  x: number;
  z: number;
  /** Direzione della porta nel mondo (radianti, 0 = verso +z). */
  door: number;
  h: number;
}
export interface SkyThing {
  az: number;
  el: number;
  name: string;
  w: number;
}
export interface Star {
  az: number;
  el: number;
  r: number;
  sparkle: boolean;
}

export function blob(r: () => number, cx: number, cz: number, rad: number, n = 11): V3[] {
  const ph = r() * Math.PI * 2;
  return Array.from({ length: n }, (_, i) => {
    const a = ph + (i / n) * Math.PI * 2;
    const k = rad * (0.7 + 0.55 * r());
    return { x: cx + Math.sin(a) * k, y: 0, z: cz + Math.cos(a) * k * (0.8 + 0.3 * r()) };
  });
}

export const polar = (a: number, d: number) => ({ x: Math.sin(a) * d, z: Math.cos(a) * d });

export function buildWorld() {
  const r = rng(20261124);
  const patches: Patch[] = [];
  // Il campo: terra battuta con il bordo irregolare, che sfuma nel prato dove crescono i pini.
  const camp: V3[] = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    const d = RIM * (0.86 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * r());
    return { x: Math.sin(a) * d, y: 0, z: Math.cos(a) * d };
  });
  patches.push({ pts: camp, fill: '#A56A35', opacity: 1 });
  // zona calpestata attorno a totem e fuoco
  patches.push({ pts: blob(r, 0, 60, 250, 16), fill: '#B97F45', opacity: 0.9 });
  patches.push({ pts: blob(r, 0, FIRE_Z, 120, 12), fill: '#C68C50', opacity: 0.8 });
  // variazioni della terra
  const dirt = ['#94602F', '#B27741', '#8A582B', '#BD8650', '#9E6A38'];
  for (let i = 0; i < 18; i++) {
    const { x, z } = polar(r() * Math.PI * 2, 90 + r() * 400);
    patches.push({ pts: blob(r, x, z, 30 + r() * 60), fill: dirt[i % dirt.length], opacity: 0.55 + r() * 0.35 });
  }
  // erba verso il bordo del campo
  const grass = ['#7C8A3A', '#6C7D34', '#88923F', '#5E7231'];
  for (let i = 0; i < 22; i++) {
    const { x, z } = polar(r() * Math.PI * 2, 380 + r() * 260);
    patches.push({ pts: blob(r, x, z, 40 + r() * 80), fill: grass[i % grass.length], opacity: 0.7 + r() * 0.3 });
  }

  // Tende attorno al totem, porta verso il centro (con uno scarto), a distanze diverse.
  const tents: Tent[] = [
    [18, 300, 0.25, 168],
    [70, 410, -0.35, 150],
    [118, 330, 0.18, 160],
    [168, 440, -0.2, 150],
    [214, 310, 0.3, 166],
    [262, 420, -0.28, 152],
    [312, 340, 0.16, 162],
    [78, 235, 0.2, 178],
    [292, 240, -0.25, 176],
  ].map(([deg, d, jit, h]) => {
    const a = (deg * Math.PI) / 180;
    return { ...polar(a, d), door: a + Math.PI + jit, h };
  });

  const props: Prop[] = [];
  const free = (x: number, z: number, min: number) =>
    tents.every((t) => Math.hypot(t.x - x, t.z - z) > 70) && Math.hypot(x, z - FIRE_Z) > 75 && Math.hypot(x, z) > 95 && props.every((p) => Math.hypot(p.x - x, p.z - z) > min);
  const scatter = (prefix: string, variants: number, count: number, d0: number, d1: number, h0: number, h1: number, min: number, rim = false) => {
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 30; tries++) {
      const { x, z } = polar(r() * Math.PI * 2, d0 + r() * (d1 - d0));
      if (!free(x, z, min)) continue;
      props.push({ name: `${prefix}-${Math.floor(r() * variants)}`, x, z, h: h0 + r() * (h1 - h0), rim });
      placed++;
    }
  };
  // I pini: una corona fitta sul bordo del campo, che riempie l'orizzonte, e qualcuno più dentro.
  scatter('pine', 6, 64, RIM * 0.95, RIM * 1.15, 160, 260, 34, true);
  scatter('pine', 6, 6, 460, 540, 200, 260, 80);
  scatter('bush', 4, 24, 300, 600, 34, 52, 30);
  scatter('bush', 4, 10, 140, 300, 30, 44, 30);
  scatter('rock', 4, 16, 120, 560, 22, 42, 30);
  scatter('grass', 4, 34, 105, 600, 16, 28, 22);
  scatter('flower', 4, 14, 140, 560, 18, 28, 26);

  const sky: SkyThing[] = Array.from({ length: 12 }, (_, i) => ({
    az: (i / 12) * Math.PI * 2 + r() * 0.3,
    el: (14 + r() * 22) * (Math.PI / 180),
    name: `cloud-${Math.floor(r() * 6)}`,
    w: 70 + r() * 60,
  }));
  const stars: Star[] = Array.from({ length: 700 }, (_, i) => ({
    az: r() * Math.PI * 2,
    el: (6 + r() * 58) * (Math.PI / 180),
    r: i % 6 === 0 ? 6 + r() * 5 : 1 + r() * 1.6,
    sparkle: i % 6 === 0,
  }));
  return { patches, tents, props, sky, stars };
}

export const WORLD = buildWorld();

export const MOON = { az: (13 * Math.PI) / 180, el: (32 * Math.PI) / 180 };


// ── utilità di disegno ─────────────────────────────────────────────────────

/** Percorso (sintassi SVG) di una scintilla a quattro punte. */
export function sparklePath(x: number, y: number, s: number) {
  const k = s * 0.2;
  return `M${x} ${y - s} Q${x + k} ${y - k} ${x + s} ${y} Q${x + k} ${y + k} ${x} ${y + s} Q${x - k} ${y + k} ${x - s} ${y} Q${x - k} ${y - k} ${x} ${y - s} Z`;
}

/** Punto all'infinito (azimut, elevazione) sullo schermo, o null se fuori dal campo visivo. */
export function skyPoint(v: View, az: number, el: number) {
  const d = wrapPi(az - v.psi);
  if (Math.abs(d) > 1.25) return null;
  return { x: F * Math.tan(d), y: (-F * Math.tan(el)) / Math.cos(d), k: 1 / Math.cos(d) };
}

export function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
