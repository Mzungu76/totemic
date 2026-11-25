/**
 * Accampamento in prospettiva. Tutto il paesaggio è il «piatto rotante»: terreno, fuoco, tende,
 * cespugli, i pini sul bordo del campo, e in lontananza foresta, montagne, nuvole, luna e stelle
 * girano insieme al totem attorno al suo asse. La camera è ferma e guarda in orizzontale:
 * le cose lontane sono più piccole e più vicine all'orizzonte, quelle vicine più grandi e più in basso.
 *
 * Mondo: totem nell'origine, y in alto, la camera sta sull'asse +z (davanti) a distanza CAM_D
 * e altezza CAM_H. Il fuoco è a z = +FIRE_Z, davanti al totem. La rotazione del paesaggio `yawDeg`
 * usa la stessa convenzione della vecchia camera orbitale (x' = x·cos + z·sin).
 */
import { memo, useMemo, type CSSProperties, type ReactNode } from 'react';
import type { RenderBlock } from '../components/TotemRenderer';
import { INK } from '../art/AnimalEmblem';
import { blockBaseYOf, SLIM_DIMS } from '../geometry/hexPrism';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_SPRITES, SPRITE_UNITS, TENT_ATLAS, TILE_H, TILE_W, type BlockAtlas } from '../sprites/blockSprites';
import { allSceneryUrls, scenery } from '../sprites/scenery';
import { SacredFireSprite } from './SacredFire';
import { ViewStones, type StoneSpec } from './ViewStones';

/** Focale (unità schermo): con F = CAM_D il totem sull'asse ha scala 1. */
const F = 560;
const CAM_D = 560;
/** Altezza dell'occhio: l'orizzonte taglia il totem all'altezza del secondo blocco. */
const CAM_H = 141;
const NEAR = 30;
/** Raggio del campo: sul bordo crescono i pini. */
const RIM = 620;
const FIRE_Z = 140;
/** Gradi per tocco di freccia. */
export const CAMP_STEP_DEG = 60;

// ── proiezione ──────────────────────────────────────────────────────────────

interface V3 {
  x: number;
  y: number;
  z: number;
}
interface Pt {
  x: number;
  y: number;
  depth: number;
  /** Scala alla profondità del punto (1 = asse del totem). */
  s: number;
}

function makeView(yawDeg: number) {
  const psi = (yawDeg * Math.PI) / 180;
  const c = Math.cos(psi);
  const sn = Math.sin(psi);
  const toCam = (p: V3) => ({ x: p.x * c + p.z * sn, y: p.y - CAM_H, depth: CAM_D - (-p.x * sn + p.z * c) });
  const fromCam = (q: { x: number; y: number; depth: number }): Pt => {
    const s = F / q.depth;
    return { x: q.x * s, y: -q.y * s, depth: q.depth, s };
  };
  const project = (p: V3): Pt => fromCam(toCam(p));
  /** Poligono sul terreno: ritaglio sul piano vicino (Sutherland–Hodgman) e proiezione. */
  const projectPoly = (pts: V3[]): string | null => {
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
    return out
      .map(fromCam)
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');
  };
  return { psi, project, projectPoly, toCam };
}

type View = ReturnType<typeof makeView>;

const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// ── contenuto del mondo (deterministico) ───────────────────────────────────

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

interface Patch {
  pts: V3[];
  fill: string;
  opacity: number;
}
interface Prop {
  name: string;
  x: number;
  z: number;
  h: number;
  rim?: boolean;
}
interface Tent {
  x: number;
  z: number;
  /** Direzione della porta nel mondo (radianti, 0 = verso +z). */
  door: number;
  h: number;
}
interface SkyThing {
  az: number;
  el: number;
  name: string;
  w: number;
}
interface Star {
  az: number;
  el: number;
  r: number;
  sparkle: boolean;
}

function blob(r: () => number, cx: number, cz: number, rad: number, n = 11): V3[] {
  const ph = r() * Math.PI * 2;
  return Array.from({ length: n }, (_, i) => {
    const a = ph + (i / n) * Math.PI * 2;
    const k = rad * (0.7 + 0.55 * r());
    return { x: cx + Math.sin(a) * k, y: 0, z: cz + Math.cos(a) * k * (0.8 + 0.3 * r()) };
  });
}

const polar = (a: number, d: number) => ({ x: Math.sin(a) * d, z: Math.cos(a) * d });

function buildWorld() {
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

const WORLD = buildWorld();

/**
 * Tutte le immagini vengono caricate e decodificate una volta sola all'avvio e tenute in memoria:
 * quando la scena cambia vista o fa entrare un oggetto, l'immagine è già pronta e non sparisce mai.
 */
const KEEP: HTMLImageElement[] = [];
if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  const urls = new Set<string>([...Object.values(BLOCK_SPRITES).map((a) => a.href), TENT_ATLAS.href, ...allSceneryUrls()]);
  urls.forEach((u) => {
    if (!u) return;
    const im = new Image();
    im.src = u;
    im.decode?.().catch(() => undefined);
    KEEP.push(im);
  });
}
const MOON = { az: (13 * Math.PI) / 180, el: (32 * Math.PI) / 180 };

// ── pezzi della scena ──────────────────────────────────────────────────────

function sparklePath(x: number, y: number, s: number) {
  const k = s * 0.2;
  return `M${x} ${y - s} Q${x + k} ${y - k} ${x + s} ${y} Q${x + k} ${y + k} ${x} ${y + s} Q${x - k} ${y + k} ${x - s} ${y} Q${x - k} ${y - k} ${x} ${y - s} Z`;
}

/** Punto all'infinito (azimut, elevazione) sullo schermo, o null se fuori dal campo visivo. */
function skyPoint(v: View, az: number, el: number) {
  const d = wrapPi(az - v.psi);
  if (Math.abs(d) > 1.25) return null;
  return { x: F * Math.tan(d), y: (-F * Math.tan(el)) / Math.cos(d), k: 1 / Math.cos(d) };
}

function Moon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(0.56)`}>
      <g>
        <circle r={220} fill="url(#moonHalo)" />
        <circle r={110} fill="url(#moonHalo)" />
      </g>
      <circle r={88} fill="none" stroke="#FFE9A0" strokeWidth={1.4} opacity={0.22} />
      <circle r={122} fill="none" stroke="#FFE9A0" strokeWidth={1.1} strokeDasharray="2 9" opacity={0.26} />
      <circle r={50} fill="url(#moonDisc)" stroke={INK} strokeWidth={3.6} />
      <g fill="#F0C040" opacity={0.85}>
        <ellipse cx={-15} cy={-12} rx={9.5} ry={8} />
        <ellipse cx={17} cy={4} rx={12} ry={9.5} />
        <ellipse cx={-5} cy={22} rx={7} ry={5.6} />
        <ellipse cx={22} cy={-24} rx={5} ry={4.3} />
      </g>
      <path d="M-31 -26 Q-19 -40 -3 -41 Q-21 -35 -29 -19 Z" fill="#FFF6C8" opacity={0.9} />
      <path d="M34 19 Q26 38 5 45 Q31 45 40 22 Z" fill="#E8B83A" opacity={0.7} />
    </g>
  );
}

/** Striscia panoramica all'infinito (cilindro attorno alla camera), ripetuta `n` volte in un giro. */
function Strip({ v, name, n, bottom, halfW }: { v: View; name: string; n: number; bottom: number; halfW: number }) {
  const img = scenery(name);
  const W = (2 * Math.PI * F) / n;
  const H = (W * img.h) / img.w;
  const off = ((((-F * v.psi) % W) + W) % W) - W;
  // Numero fisso di tasselli con chiave stabile: scorrono, ma non vengono mai ricreati.
  const tiles: ReactNode[] = [];
  const count = Math.ceil((2 * halfW) / W) + 3;
  for (let i = 0; i < count; i++) {
    const x = off - W + i * W;
    tiles.push(<image key={i} href={img.href} x={x} y={bottom - H} width={W + 1} height={H} preserveAspectRatio="none" />);
  }
  return <g>{tiles}</g>;
}

/** Basamento esagonale in prospettiva, ruota con il paesaggio. */
function Plinth({ v }: { v: View }) {
  const R = SLIM_DIMS.baseRadius;
  const H = SLIM_DIMS.baseHeight;
  const ring = (y: number) => Array.from({ length: 6 }, (_, k) => {
    const a = ((k * 60 + 30) * Math.PI) / 180;
    return { x: Math.sin(a) * R, y, z: Math.cos(a) * R };
  });
  const lo = ring(0);
  const hi = ring(H);
  const faces: { d: number; node: ReactNode }[] = [];
  for (let k = 0; k < 6; k++) {
    const k2 = (k + 1) % 6;
    const mid = { x: (lo[k].x + lo[k2].x) / 2, y: 0, z: (lo[k].z + lo[k2].z) / 2 };
    const m = v.toCam(mid);
    const o = v.toCam({ x: mid.x * 2, y: 0, z: mid.z * 2 });
    const nx = o.x - m.x;
    const nd = o.depth - m.depth;
    const nl = Math.hypot(nx, nd) || 1;
    // visibile se la normale uscente guarda verso la camera (che sta in x = 0, profondità 0)
    if (nx * -m.x + nd * -m.depth <= 0) continue;
    const lightness = 0.6 + 0.4 * Math.max(0, (nx * -0.6 + nd * -0.8) / nl);
    const p = [lo[k], lo[k2], hi[k2], hi[k]].map(v.project);
    const pts = p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
    // zigzag inciso sulla faccia
    const zig: string[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const q = v.project({ x: lo[k].x + (lo[k2].x - lo[k].x) * t, y: i % 2 ? H * 0.32 : H * 0.62, z: lo[k].z + (lo[k2].z - lo[k].z) * t });
      zig.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
    }
    const stripe = [lo[k], lo[k2]].flatMap((q) => [v.project({ ...q, y: H * 0.8 }), v.project({ ...q, y: H })]);
    faces.push({
      d: m.depth,
      node: (
        <g key={k}>
          <polygon points={pts} fill={shadeHex('#7a4526', lightness)} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <polygon points={[stripe[0], stripe[2], stripe[3], stripe[1]].map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')} fill="#D9A13B" stroke={INK} strokeWidth={1.6} />
          <polyline points={zig.join(' ')} fill="none" stroke="#E2B048" strokeWidth={2.6} strokeLinejoin="round" />
        </g>
      ),
    });
  }
  faces.sort((a, b) => b.d - a.d);
  const top = hi.map(v.project).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
  return (
    <g>
      {faces.map((f) => f.node)}
      <polygon points={top} fill="#9A5B34" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}

function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

// ── scena ──────────────────────────────────────────────────────────────────

export interface CampSceneProps {
  blocks: readonly RenderBlock[];
  yawDeg: number;
  /** Dimensioni in pixel del contenitore: la vista lo riempie senza bande. */
  width: number;
  height: number;
  /** Frecce a terra per girare il paesaggio. Senza, le frecce non compaiono. */
  /** Toccando una pietra: di quanti passi da 60° gira il paesaggio (da −2 a 3) per portare quel lato di fronte. */
  onTurn?: (steps: number) => void;
  fireLit?: boolean;
  interactive?: boolean;
  onSelect?: (stackIndex: number) => void;
  /** Blocco evidenziato (posizione, 0 = base). */
  /** Blocco (o gruppo di blocchi) scelto: brilla con una luce che pulsa. */
  selected?: number | readonly number[] | null;
  /** Preparazione del totem: i blocchi cadono uno dopo l'altro. Valore = scala dei tempi (1 = normale), 0/assente = niente. */
  intro?: number;
  /** Vittoria: raggi di luce dietro il totem, i blocchi si accendono a ondata dal basso, faville che salgono. */
  victory?: boolean;
  /** locked[i]: il collegamento sotto il blocco i è chiuso (collare dorato). */
  locked?: readonly boolean[];
  /** Posizioni p per cui è possibile scambiare i blocchi p e p+1: compare un pulsante tra i due. */
  swapMarks?: readonly number[];
  onSwapPick?: (pos: number) => void;
  /** Livello per elementi ancorati ai blocchi (fumetti, indicatori), in pixel del contenitore. */
  overlay?: (api: SceneOverlayApi) => ReactNode;
  /** Spazio (px) in alto e in basso occupato dall'interfaccia: il totem resta tra i due. */
  /** Ingrandimento del totem (1 = il riquadro contiene tutto il totem con un po' d'aria; >1 avvicina la camera, ancorata alla base). */
  zoom?: number;
  insetTop?: number;
  insetBottom?: number;
  /** Effetti in corso sulle teste (punteggio, rotazione, scambio, tocco): si disegnano sopra tutto e si spengono da soli. */
  effects?: readonly SceneEffect[];
  /** Anello pulsante attorno a un blocco (scelto da te o annunciato da un bot). */
  haloPos?: number | null;
}

export interface SceneEffect {
  /** Identificatore unico: un effetto nuovo riparte da capo. */
  id: string;
  /** Posizione del blocco (0 = base). */
  pos: number;
  /** 'glue': due blocchi si incollano (pos = il blocco sotto il giunto); 'fire': la base si incolla al Fuoco. */
  kind: 'score' | 'moved' | 'swap' | 'touch' | 'align' | 'glue' | 'fire';
  points?: number;
}

export interface SceneOverlayApi {
  width: number;
  height: number;
  /** Rettangolo (px) del blocco in posizione `pos`. */
  blockRect: (pos: number) => { left: number; top: number; width: number; height: number };
}

/**
 * Gli oggetti del mondo (tende, alberi, cespugli, sassi, il totem, il fuoco) sono elementi HTML che restano
 * SEMPRE nello stesso posto dell'albero DOM: a ogni fotogramma cambiano solo trasformazione, z-index e
 * visibilità. Se invece si riordinassero i nodi per la profondità (come in un SVG), il browser toglierebbe e
 * rimetterebbe le immagini ad ogni fotogramma, ridecodificandole: era quello a far sfarfallare totem e tende.
 */
const ITEM: CSSProperties = { position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', pointerEvents: 'none', userSelect: 'none' };
const zOf = (depth: number) => Math.max(1, Math.round(3000 - depth));

function Atlas({ href, cols, rows, tile, w, h, opacity = 1 }: { href: string; cols: number; rows: number; tile: number; w: number; h: number; opacity?: number }) {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity }}>
      <img src={href} alt="" draggable={false} style={{ position: 'absolute', left: 0, top: 0, width: w * cols, height: h * rows, maxWidth: 'none', transform: `translate(${-(tile % cols) * w}px, ${-Math.floor(tile / cols) * h}px)` }} />
    </div>
  );
}

function CampSceneImpl({ blocks, yawDeg, width, height, onTurn, fireLit = false, interactive = false, onSelect, selected = null, intro = 0, victory = false, locked, swapMarks, onSwapPick, overlay, insetTop = 0, insetBottom = 0, zoom = 1, effects, haloPos = null }: CampSceneProps) {
  const v = useMemo(() => makeView(yawDeg), [yawDeg]);
  const aspect = width > 0 && height > 0 ? width / height : 0.55;

  // Riquadro: dal cielo sopra il totem alle frecce in basso; la larghezza segue lo schermo.
  const bottom = 262;
  // altezza del totem: segue il numero di blocchi, quindi un totem più basso viene ingrandito per riempire lo schermo
  const TOTEM_TOP = blockBaseYOf(SLIM_DIMS, Math.max(1, blocks.length) - 1) + SPRITE_UNITS;
  const needTop = -(TOTEM_TOP - CAM_H) - 8;
  const baseH = bottom - needTop;
  const frac = height > 0 ? Math.min(0.7, (insetTop + insetBottom) / height) : 0;
  const hMin = baseH / (1 - frac);
  let w = Math.max(230, hMin * aspect);
  let h = w / aspect;
  if (h < hMin) {
    h = hMin;
    w = h * aspect;
  }
  w /= zoom;
  h /= zoom;
  const halfW = w / 2;
  const unitPerPx = height > 0 ? h / height : 0;
  const top = bottom + insetBottom * unitPerPx - h;
  const sx = (width > 0 ? width : 360) / w;
  // coordinate scena → pixel nel contenitore
  const px = (x: number) => (x + halfW) * sx;
  const py = (y: number) => (y - top) * sx;
  const vbox = `${(-halfW).toFixed(1)} ${top.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;

  // Frecce ad arco attorno alla base del totem, scavate nel terreno davanti.
  const arc = { cx: 0, cy: CAM_H + 2, rx: Math.min(168, halfW - 26), ry: 104 };
  // pietre luminose attorno al basamento, una per lato dell'esagono (a passi di 60°)
  const STONE_R = Math.min(190, halfW * 0.86); // le pietre restano sempre dentro lo schermo, anche col totem ingrandito
  const stones: StoneSpec[] = [0, 1, 2, 3, 4, 5].map((k) => {
    const th = (k * Math.PI) / 3;
    const p = v.project({ x: STONE_R * Math.sin(th), y: 0, z: STONE_R * Math.cos(th) });
    const az = (((k * 60 + yawDeg) % 360) + 360) % 360; // azimut sullo schermo: 0 = di fronte
    const turns = Math.round((az > 180 ? 360 - az : -az) / 60);
    return { x: p.x, y: p.y, s: p.s, side: k, turns: az < 1 || az > 359 ? 0 : turns, behind: Math.abs(az - 180) < 95 };
  });
  const onArc = (x: number, y: number) => y > CAM_H + 20 && Math.abs(Math.hypot(x / arc.rx, (y - arc.cy) / arc.ry) - 1) < 0.4;
  const offscreen = (p: Pt, wd: number) => Math.abs(p.x) - wd / 2 > halfW + 10;
  const fire = v.project({ x: 0, y: 0, z: FIRE_Z });

  // ── cielo (stelle, luna, nuvole): elementi sempre presenti ──
  const moon = skyPoint(v, MOON.az, MOON.el);
  const dots: string[] = [];
  const sparkles: ReactNode[] = [];
  WORLD.stars.forEach((st, i) => {
    const p = skyPoint(v, st.az, st.el);
    if (!p || Math.abs(p.x) > halfW + 10 || p.y < top - 10) return;
    if (st.sparkle) sparkles.push(<path key={i} className={i % 3 === 0 ? 'camp-twinkle' : undefined} d={sparklePath(p.x, p.y, st.r)} fill="#FFF3C4" style={i % 3 === 0 ? { animationDelay: `${(i % 5) * 0.6}s` } : undefined} />);
    else dots.push(`M${p.x.toFixed(1)} ${p.y.toFixed(1)}h0`);
  });
  const starDots = dots.join('');

  // ── oggetti: tende ──
  const tentEls = WORLD.tents.map((t, i) => {
    const base = v.project({ x: t.x, y: 0, z: t.z });
    const th = t.h;
    const tw = (th * TENT_ATLAS.tw) / TENT_ATLAS.th;
    let hidden = base.depth < CAM_D - 80;
    if (!hidden && offscreen(base, tw * base.s)) hidden = true;
    const c = v.toCam({ x: t.x, y: 0, z: t.z });
    const door = v.toCam({ x: t.x + Math.sin(t.door), y: 0, z: t.z + Math.cos(t.door) });
    const dx = door.x - c.x;
    const dz = c.depth - door.depth;
    const phi = Math.atan2(dx * c.depth - dz * -c.x, dx * -c.x + dz * c.depth);
    // vista della tenda: due viste vicine si sfumano (la nuova sopra la vecchia, che resta piena) così girando non scatta
    const tpos = (phi * 180) / Math.PI / 60;
    const tf = Math.floor(tpos);
    const tt = tpos - tf;
    const tu = Math.min(1, Math.max(0, (tt - 0.38) / 0.24));
    const tblend = tt < 0.004 ? 0 : tt > 0.996 ? 1 : tu * tu * (3 - 2 * tu);
    const tileA = (((tblend >= 1 ? tf + 1 : tf) % 6) + 6) % 6;
    const tileB = ((((tf + 1) % 6) + 6) % 6);
    const idx = tblend > 0.5 ? tileB : tileA;
    const W = tw * sx;
    const H = th * sx;
    return {
      shadow: hidden ? null : <ellipse key={`ts${i}`} cx={base.x} cy={base.y} rx={tw * base.s * 0.46} ry={tw * base.s * 0.46 * (CAM_H / base.depth) * 1.4} fill={INK} opacity={0.22} />,
      el: (
        <div
          key={`t${i}`}
          className="camp-item"
          data-tile={idx}
          style={{ ...ITEM, width: W, height: H, visibility: hidden ? 'hidden' : 'visible', zIndex: zOf(base.depth), transform: `translate(${px(base.x).toFixed(1)}px, ${py(base.y).toFixed(1)}px) scale(${base.s.toFixed(4)}) translate(-50%, -97%)` }}
        >
          <Atlas href={TENT_ATLAS.href} cols={TENT_ATLAS.cols} rows={TENT_ATLAS.rows} tile={tileA} w={W} h={H} />
          {tblend > 0 && tblend < 1 && <Atlas href={TENT_ATLAS.href} cols={TENT_ATLAS.cols} rows={TENT_ATLAS.rows} tile={tileB} w={W} h={H} opacity={tblend} />}
        </div>
      ),
    };
  });

  // ── oggetti: alberi, cespugli, sassi, erba, fiori ──
  const propEls = WORLD.props.map((o, i) => {
    const base = v.project({ x: o.x, y: 0, z: o.z });
    const tall = o.name.startsWith('pine') || o.name.startsWith('bush');
    const s = scenery(o.rim ? `${o.name}-far` : o.name);
    const hw = (o.h * s.w) / s.h;
    let hidden = base.depth < (tall ? CAM_D - 60 : 330) || offscreen(base, hw * base.s) || onArc(base.x, base.y);
    if (!hidden && Math.hypot(base.x - fire.x, base.y - fire.y) < 40 * fire.s) hidden = true;
    return (
      <img
        key={`p${i}`}
        className="camp-item"
        src={s.href}
        alt=""
        draggable={false}
        style={{ ...ITEM, width: hw * sx, height: o.h * sx, maxWidth: 'none', visibility: hidden ? 'hidden' : 'visible', zIndex: zOf(base.depth), transform: `translate(${px(base.x).toFixed(1)}px, ${py(base.y).toFixed(1)}px) scale(${base.s.toFixed(4)}) translate(-50%, -96%)` }}
      />
    );
  });

  // ── fuoco ──
  const fireEl = (
    <svg
      key="fire"
      width={1}
      height={1}
      overflow="visible"
      style={{ ...ITEM, zIndex: zOf(fire.depth), transform: `translate(${px(fire.x).toFixed(1)}px, ${py(fire.y).toFixed(1)}px) scale(${(fire.s * sx).toFixed(4)})` }}
    >
      <defs>
        <radialGradient id="fireAir" cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor="#FFD27A" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#F39A2E" stopOpacity="0.35" />
          <stop offset="1" stopColor="#F39A2E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <SacredFireSprite lit={fireLit} />
    </svg>
  );

  // ── totem: basamento (SVG) e blocchi (atlanti) ──
  const ordered = [...blocks].sort((a, b) => a.stackIndex - b.stackIndex);
  const blockEls = ordered.map((b) => {
    const atlas: BlockAtlas | undefined = BLOCK_SPRITES[b.def.animal];
    const y0 = blockBaseYOf(SLIM_DIMS, b.stackIndex);
    const k = SPRITE_UNITS / TILE_H;
    const tw = TILE_W * k;
    const W = tw * sx;
    const H = SPRITE_UNITS * sx;
    const angle = b.angle - yawDeg / 60;
    let a = 0;
    let c = 0;
    let blend = 0;
    if (atlas) {
      const n = atlas.tiles.length;
      const pos = (angle * n) / 6;
      const f = Math.floor(pos);
      const t = pos - f;
      const slot = (m: number) => atlas.tiles[(((-m) % n) + n) % n];
      a = slot(f);
      c = slot(f + 1);
      const u = Math.min(1, Math.max(0, (t - 0.38) / 0.24));
      blend = t < 0.004 ? 0 : t > 0.996 ? 1 : u * u * (3 - 2 * u);
      // la vista che arriva sfuma sopra quella che se ne va, che resta piena: lo sfondo non traspare mai
      if (t > 0.996) a = c;
      if (a === c) blend = 0;
    }
    const isSel = Array.isArray(selected) ? selected.includes(b.stackIndex) : selected === b.stackIndex;
    const glue = effects?.find((e) => (e.kind === 'glue' && (e.pos === b.stackIndex || e.pos + 1 === b.stackIndex)) || (e.kind === 'fire' && b.stackIndex === 0));
    const glueClass = glue ? ` camp-block--glue${Number.parseInt(glue.id, 10) % 2 ? 'B' : 'A'}` : '';
    return (
      <div
        key={b.def.id}
        className={`block camp-block${interactive ? ' block--interactive' : ''}${isSel ? ' camp-block--sel' : ''}${glueClass}${victory ? ' camp-block--victory' : ''}${intro ? ' camp-block--drop' : ''}`}
        data-testid={`block-${b.stackIndex + 1}`}
        data-animal={b.def.animal}
        data-tile={blend > 0.5 ? c : a}
        role={interactive ? 'button' : undefined}
        aria-label={`Blocco ${b.stackIndex + 1}`}
        style={{
          position: 'absolute',
          left: px(-tw / 2),
          top: py(CAM_H - y0 - SPRITE_UNITS),
          width: W,
          height: H,
          pointerEvents: 'none',
          ['--i' as string]: b.stackIndex,
          ['--k' as string]: intro || 1,
        }}
      >
        {interactive && (
          <div
            data-testid={`hit-${b.stackIndex + 1}`}
            onClick={onSelect ? () => onSelect(b.stackIndex) : undefined}
            style={{ position: 'absolute', left: W * 0.1, width: W * 0.8, bottom: 0, height: SLIM_DIMS.height * sx, pointerEvents: 'auto', cursor: 'pointer', zIndex: 5 }}
          />
        )}
        {atlas && <Atlas href={atlas.href} cols={ATLAS_COLS} rows={ATLAS_ROWS} tile={a} w={W} h={H} />}
        {atlas && <Atlas href={atlas.href} cols={ATLAS_COLS} rows={ATLAS_ROWS} tile={c} w={W} h={H} opacity={blend} />}
      </div>
    );
  });

  // Nuvole: stesso elemento sempre presente, fuori campo diventa invisibile
  const cloudEls = WORLD.sky.map((c, i) => {
    const p = skyPoint(v, c.az, c.el);
    const img = scenery(c.name);
    const cw = c.w * (p ? p.k : 1);
    const ch = (cw * img.h) / img.w;
    const hidden = !p || Math.abs(p.x) - cw / 2 > halfW;
    return <image key={i} href={img.href} x={p ? p.x - cw / 2 : 0} y={p ? p.y - ch / 2 : 0} width={cw} height={ch} opacity={hidden ? 0 : 0.85} preserveAspectRatio="none" />;
  });

  const layer: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' };
  return (
    <div className="camp-layers" style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', isolation: 'isolate' }}>
      {/* sfondo: cielo, montagne, foresta lontana, terreno, ombre (nessuna immagine cambia di posto nell'albero) */}
      <svg className="camp-svg" viewBox={vbox} preserveAspectRatio="xMidYMid meet" aria-hidden style={{ ...layer, zIndex: 0 }}>
        <defs>
          <linearGradient id="campSky" gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2="0">
            <stop offset="0" stopColor="#0B1B3D" />
            <stop offset="0.55" stopColor="#173868" />
            <stop offset="1" stopColor="#3A6C9E" />
          </linearGradient>
          <linearGradient id="campMeadow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="120">
            <stop offset="0" stopColor="#3E4B35" />
            <stop offset="1" stopColor="#5E6A35" />
          </linearGradient>
          <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#FFF0B0" stopOpacity="0.8" />
            <stop offset="0.3" stopColor="#FFE27A" stopOpacity="0.45" />
            <stop offset="0.65" stopColor="#F6C445" stopOpacity="0.14" />
            <stop offset="1" stopColor="#F6C445" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="moonDisc" cx="40%" cy="36%" r="70%">
            <stop offset="0" stopColor="#FFF6C8" />
            <stop offset="0.6" stopColor="#FFE680" />
            <stop offset="1" stopColor="#F7C94B" />
          </radialGradient>
          <radialGradient id="campFireGround" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#FFC260" stopOpacity="0.7" />
            <stop offset="0.5" stopColor="#F39A2E" stopOpacity="0.22" />
            <stop offset="1" stopColor="#F39A2E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x={-halfW - 50} y={top - 50} width={w + 100} height={-top + 52} fill="url(#campSky)" />
        <path d={starDots} fill="none" stroke="#FFF6D8" strokeWidth={2.6} strokeLinecap="round" />
        {sparkles}
        {moon && Math.abs(moon.x) < halfW + 240 && <Moon x={moon.x} y={moon.y} />}
        {cloudEls}
        <Strip v={v} name="mountains-far" n={2} bottom={14} halfW={halfW} />
        <rect x={-halfW - 50} y={-2} width={w + 100} height={bottom + 60} fill="url(#campMeadow)" />
        <Strip v={v} name="forest-far" n={8} bottom={34} halfW={halfW} />
        {WORLD.patches.map((p, i) => {
          const pts = v.projectPoly(p.pts);
          return pts ? <polygon key={i} points={pts} fill={p.fill} opacity={p.opacity} /> : <polygon key={i} points="0,0" opacity={0} />;
        })}
        <ellipse className="fire-ground" cx={fire.x} cy={fire.y} rx={230 * fire.s} ry={230 * fire.s * (CAM_H / fire.depth)} fill="url(#campFireGround)" />
        {tentEls.map((t) => t.shadow)}
        <ellipse cx={0} cy={CAM_H + 4} rx={92} ry={20} fill={INK} opacity={0.3} />
      </svg>

      {/* oggetti del mondo: elementi stabili, ordinati con z-index */}
      {tentEls.map((t) => t.el)}
      {propEls}
      {fireEl}
      <svg viewBox={vbox} preserveAspectRatio="xMidYMid meet" aria-hidden style={{ ...layer, zIndex: zOf(CAM_D), pointerEvents: 'none' }}>
        <Plinth v={v} />
      </svg>
      {victory && (
        <div className="camp-victory" data-testid="victory-fx" style={{ position: 'absolute', left: px(0), top: py(CAM_H - (blockBaseYOf(SLIM_DIMS, 0) + TOTEM_TOP) / 2), width: 0, height: 0, zIndex: zOf(CAM_D) }}>
          <i className="camp-victory__rays" style={{ width: (TOTEM_TOP + 120) * sx * 1.5, height: (TOTEM_TOP + 120) * sx * 1.5 }} />
          {Array.from({ length: 22 }, (_, k) => (
            <i key={k} className="camp-ember" style={{ ['--x' as string]: `${((k * 37) % 70) - 35}px`, ['--d' as string]: `${(k % 11) * 0.22}s`, left: (((k * 53) % 100) - 50) * sx * 1.1, top: (((k * 29) % 100) - 20) * sx * 2.4 }} />
          ))}
        </div>
      )}
      <div style={{ position: 'absolute', inset: 0, zIndex: zOf(CAM_D) + 1, pointerEvents: 'none' }} data-testid="camp-totem">
        {blockEls}
        {/* preparazione: ogni blocco, atterrando, solleva un anello di polvere */}
        {intro > 0 &&
          blocks.map((_, i) => (
            <i key={`l${i}`} className="camp-landing" style={{ ['--i' as string]: i, ['--k' as string]: intro, left: px(0), top: py(CAM_H - blockBaseYOf(SLIM_DIMS, i)), width: TILE_W * (SPRITE_UNITS / TILE_H) * sx * 0.9, height: TILE_W * (SPRITE_UNITS / TILE_H) * sx * 0.22 }} />
          ))}
        {/* collari dorati: collegamenti chiusi */}
        {locked?.map((on, i) =>
          on ? (
            <i
              key={`c${i}`}
              data-testid={`collar-${i}`}
              style={{ position: 'absolute', left: px(-TILE_W * (SPRITE_UNITS / TILE_H) * 0.17), top: py(CAM_H - blockBaseYOf(SLIM_DIMS, i)) - 5, width: TILE_W * (SPRITE_UNITS / TILE_H) * 0.34 * sx, height: 9, borderRadius: 4, background: '#F6C445', border: '2.5px solid #1d130d', zIndex: 20, pointerEvents: 'none' }}
            />
          ) : null,
        )}
      </div>

      {/* fumetti e comandi ancorati ai blocchi: sopra a tutti gli oggetti del mondo */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 6100, pointerEvents: 'none' }}>
        {haloPos !== null && haloPos >= 0 && (
          <i
            className="fx-halo"
            data-testid="halo"
            style={{ position: 'absolute', left: px(-TILE_W * (SPRITE_UNITS / TILE_H) * 0.2), top: py(CAM_H - blockBaseYOf(SLIM_DIMS, haloPos) - SLIM_DIMS.height) , width: TILE_W * (SPRITE_UNITS / TILE_H) * 0.4 * sx, height: SLIM_DIMS.height * sx }}
          />
        )}
        {effects?.some((e) => e.kind === 'score') && (
          <i key={effects.filter((e) => e.kind === 'score').map((e) => e.id).join()} className="fx-fire" style={{ position: 'absolute', left: px(fire.x) - 90 * fire.s * sx, top: py(fire.y) - 120 * fire.s * sx, width: 180 * fire.s * sx, height: 160 * fire.s * sx }} />
        )}
        {effects?.map((e) => {
          const tw = TILE_W * (SPRITE_UNITS / TILE_H);
          const y0 = blockBaseYOf(SLIM_DIMS, e.pos);
          const left = px(-tw / 2);
          const top = py(CAM_H - y0 - SPRITE_UNITS);
          const W = tw * sx;
          const H = SPRITE_UNITS * sx;
          const box = { position: 'absolute' as const, left, top, width: W, height: H };
          if (e.kind === 'score') {
            return (
              <div key={e.id} className="fx fx-score" data-testid="fx-score" data-points={e.points} style={box}>
                <i className="fx-burst" />
                <i className="fx-ring" />
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} className="fx-spark" style={{ ['--a' as string]: `${k * 36}deg`, ['--d' as string]: `${W * (0.45 + (k % 3) * 0.12)}px` }} />
                ))}
                <b className="fx-pts">+{e.points}</b>
              </div>
            );
          }
          if (e.kind === 'glue') {
            // incastro: onda di luce lungo il giunto tra i due blocchi, lampo e scintille
            const jy = py(CAM_H - blockBaseYOf(SLIM_DIMS, e.pos + 1));
            return (
              <div key={e.id} className="fx fx-glue" data-testid="fx-glue" style={{ position: 'absolute', left: px(0), top: jy, width: 0, height: 0 }}>
                <i className="fx-glue__wave" style={{ width: W * 1.7, height: W * 0.5 }} />
                <i className="fx-glue__flash" style={{ width: W * 0.95 }} />
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} className="fx-spark" style={{ ['--a' as string]: `${k * 36}deg`, ['--d' as string]: `${W * (0.5 + (k % 3) * 0.13)}px` }} />
                ))}
              </div>
            );
          }
          if (e.kind === 'fire') {
            // la base si incolla al Fuoco: il fuoco divampa, onda calda sul terreno, braci che salgono
            return (
              <div key={e.id} className="fx fx-firewave" data-testid="fx-fire" style={{ position: 'absolute', left: px(fire.x), top: py(fire.y), width: 0, height: 0 }}>
                <i className="fx-firewave__ring" style={{ width: 340 * fire.s * sx, height: 340 * fire.s * sx * 0.36 }} />
                <i className="fx-firewave__ring two" style={{ width: 260 * fire.s * sx, height: 260 * fire.s * sx * 0.36 }} />
                <i className="fx-firewave__flare" style={{ width: 210 * fire.s * sx, height: 240 * fire.s * sx }} />
                {Array.from({ length: 12 }, (_, k) => (
                  <i key={k} className="camp-ember" style={{ ['--x' as string]: `${(k - 5.5) * 9}px`, ['--d' as string]: `${(k % 4) * 0.1}s`, left: (k - 5.5) * 7 * fire.s * sx, top: -10 * fire.s * sx }} />
                ))}
              </div>
            );
          }
          if (e.kind === 'align') {
            // una testa si è allineata: lampo di luce e scintille, senza punti
            return (
              <div key={e.id} className="fx fx-score fx-align" data-testid="fx-align" style={box}>
                <i className="fx-burst" />
                <i className="fx-ring" />
                {Array.from({ length: 10 }, (_, k) => (
                  <i key={k} className="fx-spark" style={{ ['--a' as string]: `${k * 36}deg`, ['--d' as string]: `${W * (0.45 + (k % 3) * 0.12)}px` }} />
                ))}
              </div>
            );
          }
          if (e.kind === 'moved') {
            return (
              <div key={e.id} className="fx fx-moved" data-testid="fx-moved" style={box}>
                <i className="fx-sweep" />
                <svg className="fx-spin" viewBox="0 0 24 24" width={W * 0.5} height={W * 0.5} fill="none" stroke="#FFE27A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M19 12 A7 7 0 1 0 12 19 M12 19 L15.5 15.5 M12 19 L8.5 15.5" />
                </svg>
              </div>
            );
          }
          if (e.kind === 'swap') {
            return (
              <div key={e.id} className="fx fx-swap" data-testid="fx-swap" style={box}>
                <i className="fx-sweep" />
              </div>
            );
          }
          return (
            <div key={e.id} className="fx fx-touch" data-testid="fx-touch" style={box}>
              <i className="fx-ripple" />
            </div>
          );
        })}
        {swapMarks?.map((p) => (
          <button
            key={`s${p}`}
            type="button"
            data-testid={`swap-${p}`}
            aria-label={`Scambia i blocchi ${p + 1} e ${p + 2}`}
            onClick={() => onSwapPick?.(p)}
            style={{ position: 'absolute', left: px(0) - 20, top: py(CAM_H - blockBaseYOf(SLIM_DIMS, p + 1)) - 20, width: 40, height: 40, borderRadius: '50%', background: '#F6C445', border: '3px solid #1d130d', boxShadow: '0 4px 0 #1d130d', display: 'grid', placeItems: 'center', zIndex: 30, pointerEvents: 'auto', cursor: 'pointer' }}
          >
            <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="#1d130d" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M8 20 V5 M4 9 L8 5 L12 9 M16 4 V19 M12 15 L16 19 L20 15" />
            </svg>
          </button>
        ))}
        {overlay?.({
          width,
          height,
          blockRect: (pos) => {
            const tw = TILE_W * (SPRITE_UNITS / TILE_H);
            const y0 = blockBaseYOf(SLIM_DIMS, pos);
            return { left: px(-tw / 2), top: py(CAM_H - y0 - SPRITE_UNITS), width: tw * sx, height: SPRITE_UNITS * sx };
          },
        })}
      </div>

      {/* atmosfera e comandi, sopra a tutto */}
      <svg className="camp-svg" viewBox={vbox} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Il totem al centro dell'accampamento" style={{ ...layer, zIndex: 6000, pointerEvents: 'none' }}>
        <defs>
          <radialGradient id="campVignette" cx="50%" cy="45%" r="75%">
            <stop offset="0.55" stopColor="#0B1430" stopOpacity="0" />
            <stop offset="1" stopColor="#0B1430" stopOpacity="0.55" />
          </radialGradient>
        </defs>
        <rect x={-halfW - 50} y={top - 50} width={w + 100} height={h + 100} fill="url(#campVignette)" />
        {onTurn && (
          <g style={{ pointerEvents: 'auto' }}>
            <ViewStones stones={stones} onPick={onTurn} />
          </g>
        )}
      </svg>
    </div>
  );
}

export const CampScene = memo(CampSceneImpl);
