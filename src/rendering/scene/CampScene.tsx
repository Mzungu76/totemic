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
import { memo, useMemo, type ReactNode } from 'react';
import type { RenderBlock } from '../components/TotemRenderer';
import { INK } from '../art/AnimalEmblem';
import { blockBaseYOf, SLIM_DIMS } from '../geometry/hexPrism';
import { BLOCK_SPRITES, SPRITE_CX, SPRITE_H, SPRITE_UNITS, SPRITE_W, TENT_H, TENT_SPRITES, TENT_W } from '../sprites/blockSprites';
import { allSceneryUrls, scenery } from '../sprites/scenery';
import { SacredFireSprite } from './SacredFire';
import { TurnArrowDefs, TurnArrows } from './TurnArrows';

/** Focale (unità schermo): con F = CAM_D il totem sull'asse ha scala 1. */
const F = 560;
const CAM_D = 560;
/** Altezza dell'occhio: l'orizzonte taglia il totem all'altezza del secondo blocco. */
const CAM_H = 141;
const NEAR = 30;
/** Raggio del campo: sul bordo crescono i pini. */
const RIM = 620;
const FIRE_Z = 140;
const TOTEM_TOP = blockBaseYOf(SLIM_DIMS, 5) + SPRITE_UNITS;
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
  scatter('pine', 6, 78, RIM * 0.95, RIM * 1.15, 160, 260, 34, true);
  scatter('pine', 6, 6, 460, 540, 200, 260, 80);
  scatter('bush', 4, 30, 300, 600, 34, 52, 30);
  scatter('bush', 4, 10, 140, 300, 30, 44, 30);
  scatter('rock', 4, 16, 120, 560, 22, 42, 30);
  scatter('grass', 4, 46, 105, 600, 16, 28, 22);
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
  const urls = new Set<string>([...Object.values(BLOCK_SPRITES).flat(), ...TENT_SPRITES, ...allSceneryUrls()]);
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
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(0.74)`}>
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

function BlockSprite({ sprites, angle, y0 }: { sprites: string[]; angle: number; y0: number }) {
  // Sull'asse la scala è 1: la base del blocco è a (CAM_H − y0) sotto l'orizzonte.
  const bottom = CAM_H - y0;
  const top = bottom - SPRITE_UNITS;
  const k = SPRITE_UNITS / SPRITE_H;
  const n = sprites.length;
  const pos = (angle * n) / 6;
  const f = Math.floor(pos);
  const t = pos - f;
  const idx = (m: number) => (((-m) % n) + n) % n;
  const u = Math.min(1, Math.max(0, (t - 0.38) / 0.24));
  const blend = u * u * (3 - 2 * u);
  // Tutte le viste restano montate (nessun cambio di immagine = nessuno sfarfallio): cambia solo l'opacità.
  // Delle due viste in gioco, quella più in basso nel disegno resta piena e quella sopra sfuma,
  // così lo sfondo non traspare mai.
  const out = idx(f);
  const inc = idx(f + 1);
  const op = (i: number) => {
    if (t < 0.004) return i === out ? 1 : 0;
    if (t > 0.996) return i === inc ? 1 : 0;
    if (i !== out && i !== inc) return 0;
    if (out === inc) return 1;
    const lower = Math.min(out, inc);
    if (i === lower) return 1;
    return i === inc ? blend : 1 - blend;
  };
  return (
    <>
      {sprites.map((href, i) => {
        const o = op(i);
        return <image key={i} href={href} x={-SPRITE_CX * k} y={top} width={SPRITE_W * k} height={SPRITE_H * k} opacity={o} visibility={o > 0 ? 'visible' : 'hidden'} preserveAspectRatio="none" />;
      })}
    </>
  );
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
  /** Rapporto larghezza/altezza del contenitore: la vista lo riempie senza bande. */
  aspect: number;
  onTurn: (dir: 1 | -1) => void;
  fireLit?: boolean;
  interactive?: boolean;
  onSelect?: (stackIndex: number) => void;
}

function CampSceneImpl({ blocks, yawDeg, aspect, onTurn, fireLit = false, interactive = false, onSelect }: CampSceneProps) {
  const v = useMemo(() => makeView(yawDeg), [yawDeg]);

  // Riquadro: dal cielo sopra il totem alle frecce in basso; la larghezza segue lo schermo.
  const bottom = 286;
  const needTop = -(TOTEM_TOP - CAM_H) - 46;
  let w = Math.max(380, (bottom - needTop) * aspect);
  let h = w / aspect;
  if (h < bottom - needTop) {
    h = bottom - needTop;
    w = h * aspect;
  }
  const halfW = w / 2;
  const top = bottom - h;

  // Frecce ad arco attorno alla base del totem, scavate nel terreno davanti.
  const arc = { cx: 0, cy: CAM_H + 2, rx: Math.min(168, halfW - 26), ry: 104 };
  const onArc = (x: number, y: number) => y > CAM_H + 20 && Math.abs(Math.hypot(x / arc.rx, (y - arc.cy) / arc.ry) - 1) < 0.4;
  // Profondità oltre la quale gli oggetti stanno «dietro» al totem.
  const items: { depth: number; node: ReactNode }[] = [];
  const offscreen = (p: Pt, width: number) => Math.abs(p.x) - width / 2 > halfW + 10;

  // Tende
  WORLD.tents.forEach((t, i) => {
    const base = v.project({ x: t.x, y: 0, z: t.z });
    if (base.depth < CAM_D - 80) return; // davanti, troppo vicine alla camera
    const k = (base.s * t.h) / TENT_H;
    const wpx = TENT_W * k;
    if (offscreen(base, wpx)) return;
    const c = v.toCam({ x: t.x, y: 0, z: t.z });
    const door = v.toCam({ x: t.x + Math.sin(t.door), y: 0, z: t.z + Math.cos(t.door) });
    const dx = door.x - c.x;
    const dz = c.depth - door.depth; // + verso la camera
    const tx = -c.x;
    const tz = c.depth; // dal centro della tenda verso la camera
    const phi = Math.atan2(dx * tz - dz * tx, dx * tx + dz * tz);
    const idx = ((Math.round((phi * 180) / Math.PI / 60) % 6) + 6) % 6;
    items.push({
      depth: base.depth,
      node: (
        <g key={`t${i}`}>
          <ellipse cx={base.x} cy={base.y} rx={wpx * 0.46} ry={wpx * 0.46 * (CAM_H / base.depth) * 1.4} fill={INK} opacity={0.22} />
          {/* le sei viste restano montate con misure fisse: a ogni fotogramma cambia solo la trasformazione */}
          <g transform={`translate(${(base.x - wpx / 2).toFixed(1)} ${(base.y - TENT_H * k * 0.97).toFixed(1)}) scale(${k.toFixed(4)})`}>
            {TENT_SPRITES.map((href, j) => (
              <image key={j} href={href} width={TENT_W} height={TENT_H} visibility={j === idx ? 'visible' : 'hidden'} preserveAspectRatio="none" />
            ))}
          </g>
        </g>
      ),
    });
  });

  // Alberi, cespugli, sassi, erba, fiori
  const fire = v.project({ x: 0, y: 0, z: FIRE_Z });
  WORLD.props.forEach((o, i) => {
    const base = v.project({ x: o.x, y: 0, z: o.z });
    const tall = o.name.startsWith('pine') || o.name.startsWith('bush');
    if (base.depth < (tall ? CAM_D - 60 : 330)) return;
    const img = scenery(o.rim ? `${o.name}-far` : o.name);
    const hpx = o.h * base.s;
    const wpx = (hpx * img.w) / img.h;
    if (offscreen(base, wpx)) return;
    // niente oggetti sopra le frecce
    if (onArc(base.x, base.y)) return;
    if (Math.hypot(base.x - fire.x, base.y - fire.y) < 40 * fire.s) return;
    items.push({
      depth: base.depth,
      node: <image key={`p${i}`} href={img.href} x={base.x - wpx / 2} y={base.y - hpx * 0.96} width={wpx} height={hpx} preserveAspectRatio="none" />,
    });
  });

  // Fuoco sacro
  items.push({
    depth: fire.depth,
    node: (
      <g key="fire" transform={`translate(${fire.x.toFixed(1)} ${fire.y.toFixed(1)}) scale(${fire.s.toFixed(3)})`}>
        <SacredFireSprite lit={fireLit} />
      </g>
    ),
  });

  // Totem (basamento + blocchi) sull'asse
  const ordered = [...blocks].sort((a, b) => a.stackIndex - b.stackIndex);
  items.push({
    depth: CAM_D,
    node: (
      <g key="totem" className="camp-totem">
        <ellipse cx={0} cy={CAM_H + 4} rx={92} ry={20} fill={INK} opacity={0.3} />
        <Plinth v={v} />
        {ordered.map((b) => {
          const sprites = BLOCK_SPRITES[b.def.animal];
          const y0 = blockBaseYOf(SLIM_DIMS, b.stackIndex);
          return (
            <g
              key={b.def.id}
              className={`block${interactive ? ' block--interactive' : ''}`}
              data-testid={`block-${b.stackIndex + 1}`}
              data-animal={b.def.animal}
              role={interactive ? 'button' : undefined}
              aria-label={`Blocco ${b.stackIndex + 1}`}
              onClick={interactive && onSelect ? () => onSelect(b.stackIndex) : undefined}
            >
              {sprites && <BlockSprite sprites={sprites} angle={b.angle - yawDeg / 60} y0={y0} />}
              <rect x={-34} y={CAM_H - y0 - SLIM_DIMS.height} width={68} height={SLIM_DIMS.height} fill="transparent" />
            </g>
          );
        })}
      </g>
    ),
  });

  items.sort((a, b) => b.depth - a.depth);

  // Cielo: le stelle piccole sono un solo tracciato (molto più leggero di centinaia di cerchi).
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

  return (
    <svg className="camp-svg" viewBox={`${(-halfW).toFixed(1)} ${top.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Il totem al centro dell'accampamento">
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
        <radialGradient id="fireAir" cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor="#FFD27A" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#F39A2E" stopOpacity="0.35" />
          <stop offset="1" stopColor="#F39A2E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="campFireGround" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFC260" stopOpacity="0.7" />
          <stop offset="0.5" stopColor="#F39A2E" stopOpacity="0.22" />
          <stop offset="1" stopColor="#F39A2E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="campVignette" cx="50%" cy="45%" r="75%">
          <stop offset="0.55" stopColor="#0B1430" stopOpacity="0" />
          <stop offset="1" stopColor="#0B1430" stopOpacity="0.55" />
        </radialGradient>
        <TurnArrowDefs />
      </defs>

      {/* cielo, stelle, luna, nuvole */}
      <rect x={-halfW - 50} y={top - 50} width={w + 100} height={-top + 52} fill="url(#campSky)" />
      <g aria-hidden>
        <path d={starDots} fill="none" stroke="#FFF6D8" strokeWidth={2.6} strokeLinecap="round" />
        {sparkles}
        {moon && Math.abs(moon.x) < halfW + 240 && <Moon x={moon.x} y={moon.y} />}
        {WORLD.sky.map((c, i) => {
          const p = skyPoint(v, c.az, c.el);
          if (!p) return null;
          const img = scenery(c.name);
          const cw = c.w * p.k;
          const ch = (cw * img.h) / img.w;
          if (Math.abs(p.x) - cw / 2 > halfW) return null;
          return <image key={i} href={img.href} x={p.x - cw / 2} y={p.y - ch / 2} width={cw} height={ch} opacity={0.85} preserveAspectRatio="none" />;
        })}
      </g>

      {/* lontano: montagne e foresta all'orizzonte, velate dalla foschia */}
      <Strip v={v} name="mountains-far" n={2} bottom={14} halfW={halfW} />
      <rect x={-halfW - 50} y={-2} width={w + 100} height={bottom + 60} fill="url(#campMeadow)" />
      <Strip v={v} name="forest-far" n={8} bottom={34} halfW={halfW} />

      {/* terreno: campo di terra battuta con macchie di colore e d'erba, che ruota */}
      <g aria-hidden>
        {WORLD.patches.map((p, i) => {
          const pts = v.projectPoly(p.pts);
          return pts ? <polygon key={i} points={pts} fill={p.fill} opacity={p.opacity} /> : null;
        })}
        <ellipse className="fire-ground" cx={fire.x} cy={fire.y} rx={230 * fire.s} ry={230 * fire.s * (CAM_H / fire.depth)} fill="url(#campFireGround)" />
      </g>

      {/* oggetti del mondo e totem, dal più lontano al più vicino */}
      {items.map((it) => it.node)}

      {/* atmosfera: angoli più scuri */}
      <rect x={-halfW - 50} y={top - 50} width={w + 100} height={h + 100} fill="url(#campVignette)" pointerEvents="none" />

      <TurnArrows onTurn={onTurn} arc={arc} />
    </svg>
  );
}

export const CampScene = memo(CampSceneImpl);
