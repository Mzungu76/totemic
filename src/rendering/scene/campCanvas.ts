/**
 * Disegno dell'accampamento su un unico canvas. Stessa grafica di prima (cielo, montagne, foresta, terreno, tende, cespugli,
 * pini, fuoco, basamento, teste), ma disegnata a ogni fotogramma con immagini già decodificate: niente elementi HTML che
 * cambiano posizione, quindi niente rasterizzazione per fotogramma, niente sfarfallii e un movimento fluido.
 * Gli oggetti si disegnano dal più lontano al più vicino; il totem sta alla profondità della sua base.
 */
import { INK } from '../art/AnimalEmblem';
import { blockBaseYOf, SLIM_DIMS } from '../geometry/hexPrism';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_BLINK_SPRITES, BLOCK_FEAR_SPRITES, BLOCK_POSE_SPRITES, BLOCK_RAGE_SPRITES, BLOCK_SLEEP_SPRITES, BLOCK_SPRITES, SPRITE_UNITS, TENT_ATLAS, TILE_H, TILE_W } from '../sprites/blockSprites';
import { scenery } from '../sprites/scenery';
import { CAM_D, CAM_H, F, FIRE_Z, MOON, makeView, shadeHex, skyPoint, sparklePath, WORLD, type Pt, type View } from './campWorld';
import { earsImage, getImage, greyImage, isDrawable, lapImage, mipFor, ragedImage, scaredImage, sleepyImage, tintedImage } from './campImages';
import { drawAmbientFx, drawBalzo, drawFireFx, drawFlight, drawGlue, drawVictoryFx, type FxEnv } from './campEffects';
import type { HopPose, Hopper } from './balzo';
import { OWL_EYE_TILES, type Bird, type EyeSpot, type FlightPose } from './flight';
import { blinkFrame, drawIdle, poseFrame } from './animalFx';
import { drawRune, drawSpeedArcs, jointGroups, speedOf } from './headFx';

/** Intensità della tinta delle teste impaurite (0 = nessuna). */
const SCARE_TINT = 0.8;
/** Con la faccia impaurita (atlante `-fear-atlas`) la tinta pallida è più lieve. */
const SCARE_TINT_FACE = 0.35;

/** Effetto in corso sul canvas, con la sua età (ms). 'fly' = Volo: l'uccello `bird` scende da `from` a `pos`. */
export interface FxItem {
  id: string;
  kind: 'glue' | 'fire' | 'fly' | 'balzo';
  pos: number;
  age: number;
  bird?: Bird;
  from?: number;
  /** Balzo: l'animale che salta (da `from` a `pos`). */
  hopper?: string;
  partner?: string;
}

export interface BlockDraw {
  animal: keyof typeof BLOCK_SPRITES;
  /** Orientazione (scatti di 60°, frazionaria durante una rotazione). */
  angle: number;
  stackIndex: number;
  /** Animale addormentato: colori spenti. */
  asleep?: boolean;
  /** Animale arrabbiato: faccia feroce (atlante `-rage-atlas`) con una leggera tinta rossa; il «Grr» è un elemento a parte. */
  angry?: boolean;
  /** Coppia in lite (Spezza e Sigilla): la faccia arrabbiata prende questa tinta (colore della coppia) invece del rosso. */
  feud?: string;
  /** Animale impaurito (versione torneo 2): colori pallidi e freddi; l'«Aah» è un elemento a parte. */
  frightened?: boolean;
  /** Testa «spenta» (grigia): non è quella su cui si sta agendo. */
  dim?: boolean;
  /** Variante «Due giri»: la testa non ha ancora fatto uno scatto oltre il Fuoco (colori un po' desaturati); dopo = colori normali. */
  lapPending?: boolean;
  /** Fase di apertura: la testa non ha ancora lasciato il Fuoco. */
  opening?: boolean;
  /** Apertura, quanto è spenta la testa (1 = spenta, 0 = colore pieno): la scena la fa scendere con una dissolvenza. */
  openFade?: number;
  /** La testa sta riprendendo colore: un lampo caldo accompagna la dissolvenza. */
  openFlash?: boolean;
  /** Volo: la testa è in aria (posizione, scostamento, inclinazione): si disegna sopra a tutte le altre. */
  fly?: FlightPose;
  /** Balzo: la testa che salta o quella che si scambia con lei (posa calcolata dal tempo). */
  hop?: HopPose;
}

export interface DrawParams {
  /** Dimensioni (px CSS) e densità del canvas. */
  width: number;
  height: number;
  dpr: number;
  /** Riquadro della scena in unità del mondo. */
  w: number;
  h: number;
  halfW: number;
  top: number;
  bottom: number;
  sx: number;
  yaw: number;
  blocks: readonly BlockDraw[];
  /** Segno di ogni giunto (sotto il blocco i): 2 = allineamento che lega (runa di luce), 1 = provvisorio (apertura), 0 = nessuno. */
  bonds?: readonly number[];
  selected: ReadonlySet<number>;
  /** Blocchi che si sono appena incollati: millisecondi trascorsi. */
  glueAge: ReadonlyMap<number, number>;
  /** Vittoria: millisecondi dall'inizio (null = nessuna). */
  victoryAge: number | null;
  /** Preparazione: scala dei tempi e millisecondi dall'inizio (null = nessuna). */
  intro: { k: number; age: number } | null;
  fireLit: boolean;
  /** Effetti in corso (colla tra teste, base incollata al Fuoco) con i millisecondi trascorsi. */
  effects: readonly FxItem[];
  /** Pagina iniziale: braci e scintilla che sale lungo il totem. */
  ambient: boolean;
  /** Tempo per le animazioni continue (fuoco, scintille). */
  time: number;
  reduced: boolean;
}

/** Intensità (0-1) della leggera tinta rossa sull'animale arrabbiato; 0 = nessuna tinta, solo la faccia. */
const RAGE_TINT = 0.5;
/** Tinta della coppia in lite (Spezza e Sigilla): leggera, il colore della coppia si mescola ai colori della testa. */
const FEUD_TINT = 0.42;
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const tri = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * 2 * x); // 0→1→0, dolce

function poly(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[]) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** Una tessera di un atlante, disegnata nel rettangolo (dx, dy, dw, dh). */
function tile(ctx: CanvasRenderingContext2D, im: CanvasImageSource, cols: number, rows: number, t: number, dx: number, dy: number, dw: number, dh: number) {
  const iw = im instanceof HTMLImageElement ? im.naturalWidth : (im as HTMLCanvasElement).width;
  const ih = im instanceof HTMLImageElement ? im.naturalHeight : (im as HTMLCanvasElement).height;
  const sw = iw / cols;
  const sh = ih / rows;
  ctx.drawImage(im, (t % cols) * sw, Math.floor(t / cols) * sh, sw, sh, dx, dy, dw, dh);
}

// ── pezzi del cielo ────────────────────────────────────────────────────────

function drawMoon(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.56, 0.56);
  for (const r of [220, 110]) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(255,240,176,.8)');
    g.addColorStop(0.3, 'rgba(255,226,122,.45)');
    g.addColorStop(0.65, 'rgba(246,196,69,.14)');
    g.addColorStop(1, 'rgba(246,196,69,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,233,160,.22)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,160,.26)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([2, 9]);
  ctx.beginPath();
  ctx.arc(0, 0, 122, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  const d = ctx.createRadialGradient(-0.2 * 100 + 0, -0.28 * 100, 0, 0, 0, 70);
  d.addColorStop(0, '#FFF6C8');
  d.addColorStop(0.6, '#FFE680');
  d.addColorStop(1, '#F7C94B');
  ctx.fillStyle = d;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,192,64,.85)';
  for (const [cx, cy, rx, ry] of [
    [-15, -12, 9.5, 8],
    [17, 4, 12, 9.5],
    [-5, 22, 7, 5.6],
    [22, -24, 5, 4.3],
  ]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,246,200,.9)';
  ctx.fill(new Path2D('M-31 -26 Q-19 -40 -3 -41 Q-21 -35 -29 -19 Z'));
  ctx.fillStyle = 'rgba(232,184,58,.7)';
  ctx.fill(new Path2D('M34 19 Q26 38 5 45 Q31 45 40 22 Z'));
  ctx.restore();
}

/** Striscia panoramica all'infinito (cilindro attorno alla camera), ripetuta `n` volte in un giro. */
function drawStrip(ctx: CanvasRenderingContext2D, v: View, name: string, n: number, bottom: number, halfW: number) {
  const img = scenery(name);
  const im = getImage(img.href);
  if (!isDrawable(im)) return;
  const W = (2 * Math.PI * F) / n;
  const H = (W * img.h) / img.w;
  const off = ((((-F * v.psi) % W) + W) % W) - W;
  const count = Math.ceil((2 * halfW) / W) + 3;
  for (let i = 0; i < count; i++) ctx.drawImage(im, off - W + i * W, bottom - H, W + 1, H);
}

// ── basamento ──────────────────────────────────────────────────────────────

function drawPlinth(ctx: CanvasRenderingContext2D, v: View) {
  const R = SLIM_DIMS.baseRadius;
  const H = SLIM_DIMS.baseHeight;
  const ring = (y: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = ((k * 60 + 30) * Math.PI) / 180;
      return { x: Math.sin(a) * R, y, z: Math.cos(a) * R };
    });
  const lo = ring(0);
  const hi = ring(H);
  const faces: { d: number; k: number; k2: number; lightness: number }[] = [];
  for (let k = 0; k < 6; k++) {
    const k2 = (k + 1) % 6;
    const mid = { x: (lo[k].x + lo[k2].x) / 2, y: 0, z: (lo[k].z + lo[k2].z) / 2 };
    const m = v.toCam(mid);
    const o = v.toCam({ x: mid.x * 2, y: 0, z: mid.z * 2 });
    const nx = o.x - m.x;
    const nd = o.depth - m.depth;
    const nl = Math.hypot(nx, nd) || 1;
    if (nx * -m.x + nd * -m.depth <= 0) continue;
    faces.push({ d: m.depth, k, k2, lightness: 0.6 + 0.4 * Math.max(0, (nx * -0.6 + nd * -0.8) / nl) });
  }
  faces.sort((a, b) => b.d - a.d);
  ctx.lineJoin = 'round';
  for (const f of faces) {
    const { k, k2 } = f;
    poly(ctx, [lo[k], lo[k2], hi[k2], hi[k]].map(v.project));
    ctx.fillStyle = shadeHex('#7a4526', f.lightness);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    const stripe = [lo[k], lo[k2]].flatMap((q) => [v.project({ ...q, y: H * 0.8 }), v.project({ ...q, y: H })]);
    poly(ctx, [stripe[0], stripe[2], stripe[3], stripe[1]]);
    ctx.fillStyle = '#D9A13B';
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#E2B048';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const q = v.project({ x: lo[k].x + (lo[k2].x - lo[k].x) * t, y: i % 2 ? H * 0.32 : H * 0.62, z: lo[k].z + (lo[k2].z - lo[k].z) * t });
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    }
    ctx.stroke();
  }
  poly(ctx, hi.map(v.project));
  ctx.fillStyle = '#9A5B34';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
}

// ── fuoco ──────────────────────────────────────────────────────────────────

const FLAMES = [
  { d: new Path2D('M-26 -2 Q-34 -34 -14 -52 Q-16 -34 -6 -30 Q-8 -52 8 -66 Q8 -44 18 -40 Q30 -28 24 -2 Z'), fill: '#E8573F', lw: 3.2, dur: 1.35, keys: [[1, 1, -2], [1.06, 0.93, 3], [0.95, 1.08, -3]] },
  { d: new Path2D('M-17 -2 Q-22 -26 -6 -42 Q-6 -28 2 -26 Q0 -44 11 -54 Q12 -36 18 -28 Q23 -14 17 -2 Z'), fill: '#F39A2E', lw: 2.6, dur: 0.95, keys: [[1, 1.02, 3], [0.92, 1.1, -4]] },
  { d: new Path2D('M-9 -2 Q-12 -16 -2 -28 Q0 -18 5 -18 Q9 -12 9 -2 Z'), fill: '#FFE27A', lw: 2.2, dur: 0.62, keys: [[1, 1, 0], [0.86, 1.14, 5]] },
] as const;
const SPARKS: [number, number][] = [[-12, 0], [8, 0.9], [-3, 1.7], [14, 2.4], [-18, 3.1]];

function drawFire(ctx: CanvasRenderingContext2D, fire: Pt, lit: boolean, time: number, reduced: boolean) {
  const s = fire.s * (lit ? 1.45 : 1);
  const t = reduced ? 0 : time / 1000;
  ctx.save();
  ctx.translate(fire.x, fire.y);
  ctx.scale(s, s);
  // bagliore nell'aria (pulsa piano)
  const glow = reduced ? 1 : 0.9 + 0.1 * Math.sin((t / 1.8) * Math.PI);
  ctx.save();
  ctx.globalAlpha = glow;
  ctx.translate(0, -18.2);
  ctx.scale(92, 78);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(255,210,122,.85)');
  g.addColorStop(0.55, 'rgba(243,154,46,.35)');
  g.addColorStop(1, 'rgba(243,154,46,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
  // cerchio di pietre
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    ctx.fillStyle = i % 2 ? '#8a949b' : '#6c7880';
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 40, Math.sin(a) * 9 + 4, 9 + (i % 3), 5.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  // tronchi
  ctx.lineCap = 'round';
  for (const [d, col] of [['M-30 4 L28 -6', '#9A5B34'], ['M-26 -6 L30 5', '#7a4526']] as const) {
    const p = new Path2D(d);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 13;
    ctx.stroke(p);
    ctx.strokeStyle = col;
    ctx.lineWidth = 8;
    ctx.stroke(p);
  }
  for (const [cx, cy] of [[-30, 4], [30, 5]]) {
    ctx.fillStyle = '#d9a46a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  // fiamme: tre strati che ondeggiano con ritmi diversi
  ctx.lineJoin = 'round';
  for (const f of FLAMES) {
    const phase = reduced ? 0 : tri(t / (f.dur * 2)) ; // 0→1→0 su due durate (andata e ritorno)
    const keys = f.keys;
    const x = phase * (keys.length - 1);
    const i = Math.min(keys.length - 2, Math.floor(x));
    const u = x - i;
    const sxk = lerp(keys[i][0], keys[i + 1][0], u);
    const syk = lerp(keys[i][1], keys[i + 1][1], u);
    const sk = lerp(keys[i][2], keys[i + 1][2], u);
    ctx.save();
    ctx.translate(0, -2);
    ctx.transform(1, 0, Math.tan((sk * Math.PI) / 180), 1, 0, 0);
    ctx.scale(sxk, syk);
    ctx.translate(0, 2);
    if (lit) {
      ctx.shadowColor = '#ffd36b';
      ctx.shadowBlur = 10 * fire.s * 3;
    }
    ctx.fillStyle = f.fill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = f.lw;
    ctx.fill(f.d);
    ctx.stroke(f.d);
    ctx.restore();
  }
  // scintille
  if (!reduced) {
    SPARKS.forEach(([x, delay], i) => {
      const dur = 2.6;
      const local = t - delay;
      if (local < 0) return;
      const p = (local % dur) / dur;
      const e = 1 - (1 - p) * (1 - p);
      const alpha = p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.88;
      const sxMove = (i % 2 ? 1 : -1) * (6 + i * 3);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = '#FFD36B';
      ctx.beginPath();
      ctx.arc(x + sxMove * e, -40 - 96 * e, (2.2 + (i % 2)) * lerp(1, 0.2, e), 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ── scena intera ───────────────────────────────────────────────────────────

/** Disegna la scena; restituisce lo scuotimento (px) da applicare al contenitore. */
export function drawCamp(ctx: CanvasRenderingContext2D, p: DrawParams): number {
  const { width, height, dpr, w, h, halfW, top, bottom, sx, yaw, time, reduced } = p;
  const v = makeView(yaw);
  const K = dpr * sx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, Math.round(width * dpr), Math.round(height * dpr));
  ctx.setTransform(K, 0, 0, K, K * halfW, -K * top);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
  const fire = v.project({ x: 0, y: 0, z: FIRE_Z });
  const arc = { cy: CAM_H + 2, rx: Math.min(168, halfW - 26), ry: 104 };
  const onArc = (x: number, y: number) => y > CAM_H + 20 && Math.abs(Math.hypot(x / arc.rx, (y - arc.cy) / arc.ry) - 1) < 0.4;
  const offscreen = (pt: Pt, wd: number) => Math.abs(pt.x) - wd / 2 > halfW + 10;
  const px1 = K; // pixel del dispositivo per unità del mondo (per scegliere la versione ridotta)

  // cielo
  const sky = ctx.createLinearGradient(0, top, 0, 0);
  sky.addColorStop(0, '#0B1B3D');
  sky.addColorStop(0.55, '#173868');
  sky.addColorStop(1, '#3A6C9E');
  ctx.fillStyle = sky;
  ctx.fillRect(-halfW - 50, top - 50, w + 100, -top + 52);
  // stelle
  ctx.fillStyle = '#FFF6D8';
  ctx.beginPath();
  const sparkles: { pt: { x: number; y: number }; r: number; i: number }[] = [];
  WORLD.stars.forEach((st, i) => {
    const pt = skyPoint(v, st.az, st.el);
    if (!pt || Math.abs(pt.x) > halfW + 10 || pt.y < top - 10) return;
    if (st.sparkle) sparkles.push({ pt, r: st.r, i });
    else {
      ctx.moveTo(pt.x + 1.3, pt.y);
      ctx.arc(pt.x, pt.y, 1.3, 0, TAU);
    }
  });
  ctx.fill();
  ctx.fillStyle = '#FFF3C4';
  for (const sp of sparkles) {
    ctx.globalAlpha = sp.i % 3 === 0 && !reduced ? 0.35 + 0.65 * tri(time / 6400 + ((sp.i % 5) * 0.6) / 6.4) : 1;
    ctx.fill(new Path2D(sparklePath(sp.pt.x, sp.pt.y, sp.r)));
  }
  ctx.globalAlpha = 1;
  // luna
  const moon = skyPoint(v, MOON.az, MOON.el);
  if (moon && Math.abs(moon.x) < halfW + 240) drawMoon(ctx, moon.x, moon.y);
  // nuvole
  WORLD.sky.forEach((c) => {
    const pt = skyPoint(v, c.az, c.el);
    if (!pt) return;
    const img = scenery(c.name);
    const im = getImage(img.href);
    if (!isDrawable(im)) return;
    const cw = c.w * pt.k;
    const ch = (cw * img.h) / img.w;
    if (Math.abs(pt.x) - cw / 2 > halfW) return;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(mipFor(im, cw * px1), pt.x - cw / 2, pt.y - ch / 2, cw, ch);
    ctx.globalAlpha = 1;
  });
  drawStrip(ctx, v, 'mountains-far', 2, 14, halfW);
  // prato
  const meadow = ctx.createLinearGradient(0, 0, 0, 120);
  meadow.addColorStop(0, '#3E4B35');
  meadow.addColorStop(1, '#5E6A35');
  ctx.fillStyle = meadow;
  ctx.fillRect(-halfW - 50, -2, w + 100, bottom + 60);
  drawStrip(ctx, v, 'forest-far', 8, 34, halfW);
  // terreno
  for (const pa of WORLD.patches) {
    const pts = v.projectPolyPts(pa.pts);
    if (!pts) continue;
    poly(ctx, pts);
    ctx.globalAlpha = pa.opacity;
    ctx.fillStyle = pa.fill;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // bagliore del fuoco sul terreno
  {
    const rx = 230 * fire.s;
    const ry = 230 * fire.s * (CAM_H / fire.depth);
    ctx.save();
    ctx.globalAlpha = reduced ? 1 : 0.9 + 0.1 * Math.sin((time / 1000 / 1.8) * Math.PI);
    ctx.translate(fire.x, fire.y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, 'rgba(255,194,96,.7)');
    g.addColorStop(0.5, 'rgba(243,154,46,.22)');
    g.addColorStop(1, 'rgba(243,154,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // oggetti del mondo, dal più lontano al più vicino
  type Obj = { depth: number; draw: () => void };
  const objs: Obj[] = [];
  const shadows: (() => void)[] = [];

  // tende
  WORLD.tents.forEach((t) => {
    const base = v.project({ x: t.x, y: 0, z: t.z });
    const th = t.h;
    const tw = (th * TENT_ATLAS.tw) / TENT_ATLAS.th;
    if (base.depth < CAM_D - 80 || offscreen(base, tw * base.s)) return;
    shadows.push(() => {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, tw * base.s * 0.46, tw * base.s * 0.46 * (CAM_H / base.depth) * 1.4, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
    const c = v.toCam({ x: t.x, y: 0, z: t.z });
    const door = v.toCam({ x: t.x + Math.sin(t.door), y: 0, z: t.z + Math.cos(t.door) });
    const dx = door.x - c.x;
    const dz = c.depth - door.depth;
    const phi = Math.atan2(dx * c.depth - dz * -c.x, dx * -c.x + dz * c.depth);
    // due viste vicine si sfumano (la nuova sopra la vecchia, che resta piena)
    const tpos = (phi * 180) / Math.PI / 60;
    const tf = Math.floor(tpos);
    const tt = tpos - tf;
    const tu = Math.min(1, Math.max(0, (tt - 0.38) / 0.24));
    const tblend = tt < 0.004 ? 0 : tt > 0.996 ? 1 : tu * tu * (3 - 2 * tu);
    const tileA = (((tblend >= 1 ? tf + 1 : tf) % 6) + 6) % 6;
    const tileB = ((((tf + 1) % 6) + 6) % 6);
    objs.push({
      depth: base.depth,
      draw: () => {
        const im = getImage(TENT_ATLAS.href);
        if (!isDrawable(im)) return;
        const dw = tw * base.s;
        const dh = th * base.s;
        const x = base.x - dw / 2;
        const y = base.y - dh * 0.97;
        tile(ctx, im, TENT_ATLAS.cols, TENT_ATLAS.rows, tileA, x, y, dw, dh);
        if (tblend > 0 && tblend < 1) {
          ctx.globalAlpha = tblend;
          tile(ctx, im, TENT_ATLAS.cols, TENT_ATLAS.rows, tileB, x, y, dw, dh);
          ctx.globalAlpha = 1;
        }
      },
    });
  });

  // alberi, cespugli, sassi, erba, fiori
  WORLD.props.forEach((o) => {
    const base = v.project({ x: o.x, y: 0, z: o.z });
    const tall = o.name.startsWith('pine') || o.name.startsWith('bush');
    const s = scenery(o.rim ? `${o.name}-far` : o.name);
    const hw = (o.h * s.w) / s.h;
    if (base.depth < (tall ? CAM_D - 60 : 330) || offscreen(base, hw * base.s) || onArc(base.x, base.y)) return;
    if (Math.hypot(base.x - fire.x, base.y - fire.y) < 40 * fire.s) return;
    objs.push({
      depth: base.depth,
      draw: () => {
        const im = getImage(s.href);
        if (!isDrawable(im)) return;
        const dw = hw * base.s;
        const dh = o.h * base.s;
        ctx.drawImage(mipFor(im, dw * px1), base.x - dw / 2, base.y - dh * 0.96, dw, dh);
      },
    });
  });

  // fuoco
  objs.push({ depth: fire.depth, draw: () => drawFire(ctx, fire, p.fireLit, time, reduced) });

  // raggi di luce della vittoria, dietro il totem
  const totemTop = blockBaseYOf(SLIM_DIMS, Math.max(1, p.blocks.length) - 1) + SPRITE_UNITS;
  if (p.victoryAge !== null) {
    objs.push({
      depth: CAM_D + 0.01,
      draw: () => {
        const D = (totemTop + 120) * 1.5;
        const cy = CAM_H - (blockBaseYOf(SLIM_DIMS, 0) + totemTop) / 2;
        const fade = Math.min(1, (p.victoryAge ?? 0) / 900);
        const R = D / 2;
        const g = ctx.createRadialGradient(0, cy, 0, 0, cy, R);
        g.addColorStop(0, `rgba(255,226,122,${0.5 * fade})`);
        g.addColorStop(0.3, `rgba(255,226,122,${0.32 * fade})`);
        g.addColorStop(0.7, `rgba(255,226,122,${0.1 * fade})`);
        g.addColorStop(1, 'rgba(255,226,122,0)');
        ctx.fillStyle = g;
        const rot = reduced ? 0 : ((time / 22000) % 1) * TAU;
        const N = 14;
        ctx.beginPath();
        for (let k = 0; k < N; k++) {
          // raggio a triangolo sottile: parte stretto dal totem e si allarga piano, sfumando verso il bordo (nessun taglio netto)
          const a0 = rot + (k * TAU) / N;
          const half = (2.6 * Math.PI) / 180;
          ctx.moveTo(0, cy);
          ctx.lineTo(Math.cos(a0 - half) * R, cy + Math.sin(a0 - half) * R);
          ctx.lineTo(Math.cos(a0 + half) * R, cy + Math.sin(a0 + half) * R);
          ctx.closePath();
        }
        ctx.fill();
      },
    });
  }

  // gufo in volo: i suoi occhi (li accendono gli effetti, sopra al buio)
  const eyeSpots: EyeSpot[] = [];
  // totem: basamento e teste
  objs.push({
    depth: CAM_D,
    draw: () => {
      drawPlinth(ctx, v);
      const k = SPRITE_UNITS / TILE_H;
      const tw = TILE_W * k;
      // orecchie davanti: dopo tutte le teste, di ogni testa (tranne quella in cima) si ridisegnano solo orecchie, corna e piume
      const earPass: (() => void)[] = [];
      const topIndex = Math.max(...p.blocks.map((x) => x.stackIndex));
      const drawBlock = (b: BlockDraw) => {
          const atlas = BLOCK_SPRITES[b.animal];
          const im0 = getImage(atlas?.href ?? '');
          if (!atlas || !isDrawable(im0)) return;
          // addormentato: con gli occhi chiusi (se l'animale li ha) e colori solo un po' spenti, altrimenti colori molto spenti
          const sleepAtlas = b.asleep ? BLOCK_SLEEP_SPRITES[b.animal] : undefined;
          const imSleep = sleepAtlas ? getImage(sleepAtlas.href) : null;
          // arrabbiato: faccia feroce (se l'animale ce l'ha) con una leggera tinta rossa
          const rageAtlas = b.angry && !b.asleep ? BLOCK_RAGE_SPRITES[b.animal] : undefined;
          const imRage = rageAtlas ? getImage(rageAtlas.href) : null;
          const fearAtlas = b.frightened && !b.asleep && !b.angry ? BLOCK_FEAR_SPRITES[b.animal] : undefined;
          const imFear = fearAtlas ? getImage(fearAtlas.href) : null;
          // l'atlante da cui viene l'immagine disegnata (per la sua maschera delle orecchie)
          const rawHref = b.dim ? atlas.href : b.asleep ? (sleepAtlas && isDrawable(imSleep) ? sleepAtlas.href : atlas.href) : rageAtlas && isDrawable(imRage) ? rageAtlas.href : fearAtlas && isDrawable(imFear) ? fearAtlas.href : atlas.href;
          const im: CanvasImageSource = b.dim ? greyImage(im0) : b.asleep ? (isDrawable(imSleep) ? sleepyImage(imSleep, 0.45) : sleepyImage(im0)) : isDrawable(imRage) ? (b.feud ? tintedImage(imRage, b.feud, FEUD_TINT) : ragedImage(imRage, RAGE_TINT)) : b.feud ? tintedImage(im0, b.feud, FEUD_TINT) : isDrawable(imFear) ? scaredImage(imFear, SCARE_TINT_FACE) : b.frightened ? scaredImage(im0, SCARE_TINT) : b.lapPending ? lapImage(im0) : im0;
          const i = b.stackIndex;
          const opening = b.openFade ?? 0;
          // Volo: l'uccello gira la faccia verso chi guarda (per la via più corta), vola così e posato torna com'era
          let angle = b.angle;
          if (b.fly && b.fly.face > 0) angle += (((((yaw / 60 - b.angle) % 6) + 9) % 6) - 3) * b.fly.face;
          // velocità della rotazione: sopra un certo passo le viste si fondono di continuo e compare la scia (non per chi vola)
          const vel = reduced ? 0 : speedOf(ctx, b.animal, b.angle, time);
          const moving = Math.abs(vel) > 0.6;
          const fl = b.fly;
          const hp = b.hop;
          const y0 = blockBaseYOf(SLIM_DIMS, fl ? fl.idx : hp ? hp.idx : i);
          let dy = CAM_H - y0 - SPRITE_UNITS;
          let alpha = 1;
          if (fl) {
            // in volo: spostata di lato, inclinata e un po' più grande, attorno al suo centro
            const cy = dy + SPRITE_UNITS / 2;
            ctx.save();
            ctx.translate(fl.x * tw, cy);
            ctx.rotate(fl.tilt);
            ctx.scale(fl.scale, fl.scale);
            ctx.translate(0, -cy);
          }
          // Balzo: la testa si schiaccia attorno ai piedi, si sposta di lato e si inclina; le ombre sono la stessa testa un attimo prima
          const hopApply = (h: HopPose) => {
            const d0 = CAM_H - blockBaseYOf(SLIM_DIMS, h.idx) - SPRITE_UNITS;
            const py = d0 + SPRITE_UNITS * 0.95;
            ctx.translate(h.x * tw, py);
            ctx.rotate(h.tilt);
            ctx.scale(h.sx, h.sy);
            ctx.translate(0, -py);
            return d0;
          };
          if (hp) {
            ctx.save();
            dy = hopApply(hp);
          }
          // preparazione: il blocco cade dall'alto con un piccolo rimbalzo
          if (p.intro) {
            const dur = 600 * p.intro.k;
            const delay = i * 240 * p.intro.k;
            const q = Math.min(1, Math.max(0, (p.intro.age - delay) / dur));
            const fall = q < 0.68 ? 1 - Math.pow(1 - q / 0.68, 3) : 1;
            let off = -(1 - fall) * (h * 0.85);
            if (q >= 0.68 && q < 0.8) off = -((q - 0.68) / 0.12) * 0.04 * SPRITE_UNITS;
            else if (q >= 0.8 && q < 0.92) off = -(1 - (q - 0.8) / 0.12) * 0.04 * SPRITE_UNITS;
            dy += off;
            alpha = q <= 0 ? 0 : Math.min(1, q / 0.06);
          }
          if (alpha <= 0) {
            if (fl || hp) ctx.restore();
            return;
          }
          const n = atlas.tiles.length;
          const pos = ((angle - yaw / 60) * n) / 6;
          const f = Math.floor(pos);
          const t = pos - f;
          const slot = (m: number) => atlas.tiles[(((-m) % n) + n) % n];
          let a = slot(f);
          const c = slot(f + 1);
          const u = Math.min(1, Math.max(0, (t - 0.38) / 0.24));
          let blend = t < 0.004 ? 0 : t > 0.996 ? 1 : u * u * (3 - 2 * u);
          // mentre gira le viste si sfumano di continuo (niente scatti tra una vista e l'altra)
          if (moving) blend = t;
          if (t > 0.996) a = c;
          if (a === c) blend = 0;
          // gufo in volo: dove sono i suoi occhi (per accenderli nel buio), dalle viste che si vedono adesso
          if (fl && b.animal === 'owl') {
            const cy = dy + SPRITE_UNITS / 2;
            const cs = Math.cos(fl.tilt);
            const sn = Math.sin(fl.tilt);
            const put = (tileIdx: number, w: number) => {
              if (w <= 0.01) return;
              for (const [fx, fy, ex, ey] of OWL_EYE_TILES[tileIdx] ?? []) {
                const lx = (fx - 0.5) * tw;
                const ly = dy + fy * SPRITE_UNITS - cy;
                eyeSpots.push({ x: fl.x * tw + fl.scale * (lx * cs - ly * sn), y: cy + fl.scale * (lx * sn + ly * cs), rx: tw * 0.047 * ex * fl.scale, ry: tw * 0.047 * ey * fl.scale, rot: fl.tilt, w });
              }
            };
            put(a, 1 - blend);
            put(c, blend);
          }
          const plain = !b.asleep && !b.angry && !b.frightened && !b.dim && !b.feud;
          // apertura: sotto la testa a colori, la stessa testa spenta; la dissolvenza scopre il colore pieno
          const desat = opening > 0 && plain && im0 instanceof HTMLImageElement ? lapImage(im0) : null;
          // scia: la vista appena passata resta un attimo, solo nei giri veloci
          const trail = Math.min(0.32, Math.max(0, (Math.abs(vel) - 3) / 14));
          // animali vivi: a riposo, con la testa girata verso di noi
          const front = a === 0 ? 1 - blend : c === 0 ? blend : 0;
          const alive = !reduced && plain && !b.lapPending && !moving && !p.intro && !fl && !hp && front > 0;
          // pose (ali, ciuffi, orecchie) e battito di ciglia: la tessera frontale si prende dai fotogrammi disegnati;
          // durante una posa niente battito (le due cose non si mescolano)
          const pf = alive && front > 0.5 ? poseFrame(b.animal, i, time) : -1;
          const bf = alive && front > 0.5 && pf < 0 ? blinkFrame(i, time) : -1;
          const frontHref = pf >= 0 ? BLOCK_POSE_SPRITES[b.animal] : bf >= 0 ? BLOCK_BLINK_SPRITES[b.animal] : undefined;
          const frontIm = frontHref ? getImage(frontHref) : null;
          const frontTile = pf >= 0 ? pf : bf;
          const frontOk = isDrawable(frontIm) && frontIm instanceof HTMLImageElement;
          let earMode = false;
          const draw = (over?: GlobalCompositeOperation, extra = 1) => {
            ctx.globalCompositeOperation = over ?? 'source-over';
            const layer = (src0: CanvasImageSource, k2: number, front0: CanvasImageSource | null, href = rawHref) => {
              const src = earMode ? earsImage(src0, href) : src0;
              const frontSrc = earMode && front0 ? earsImage(front0, frontHref ?? '') : front0;
              if (!src) return;
              const put = (view: number, k3: number) => {
                ctx.globalAlpha = alpha * extra * k2 * k3;
                if (view === 0 && frontSrc) tile(ctx, frontSrc, 2, 1, frontTile, -tw / 2, dy, tw, SPRITE_UNITS);
                else tile(ctx, src, ATLAS_COLS, ATLAS_ROWS, view, -tw / 2, dy, tw, SPRITE_UNITS);
              };
              put(a, 1);
              if (blend > 0) put(c, blend);
              if (trail > 0) put(slot(f - Math.sign(vel)), trail);
            };
            const frontSrc = frontOk ? (frontIm as HTMLImageElement) : null;
            if (desat) {
              layer(desat, 1, frontSrc && lapImage(frontSrc), atlas.href);
              if (opening < 1) layer(im, 1 - opening, frontSrc);
            } else layer(im, 1, frontSrc);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
          };
          const sel = p.selected.has(i);
          const paint = () => {
          if (sel) {
            // luce che pulsa attorno al blocco scelto
            const pulse = reduced ? 1 : 0.5 + 0.5 * Math.sin((time / 1100) * TAU);
            ctx.shadowColor = 'rgba(255,226,122,.95)';
            ctx.shadowBlur = (7 + 9 * pulse) * K;
            draw();
            ctx.shadowBlur = 0;
            ctx.shadowColor = 'transparent';
            draw('lighter', 0.1 + 0.12 * pulse);
          } else draw();
          // incastro: lampo di luce sui due blocchi
          const ga = p.glueAge.get(i);
          if (ga !== undefined && ga < 950) {
            const fl = ga < 170 ? ga / 170 : 1 - (ga - 170) / 780;
            draw('lighter', Math.max(0, fl) * 0.95);
          }
          // vittoria: i blocchi si accendono a ondata dal basso
          if (p.victoryAge !== null && !reduced) {
            const local = p.victoryAge - i * 160;
            if (local > 0) {
              const ph = (local / 1500) % 1;
              const fl = ph < 0.35 ? ph / 0.35 : 1 - (ph - 0.35) / 0.65;
              draw('lighter', Math.max(0, fl) * 0.55);
            }
          }
          // la testa lascia il Fuoco per la prima volta: riprende colore con un lampo caldo
          if (b.openFlash && opening > 0 && opening < 1) draw('lighter', Math.sin(Math.PI * (1 - opening)) * 0.45);
          };
          if (hp?.ghosts) {
            const dy0 = dy;
            const a0 = alpha;
            for (const g of hp.ghosts) {
              ctx.restore();
              ctx.save();
              dy = hopApply(g.pose);
              alpha = a0 * g.a;
              draw();
              ctx.restore();
              ctx.save();
              hopApply(hp);
            }
            dy = dy0;
            alpha = a0;
          }
          paint();
          if (i !== topIndex && !fl && !hp)
            earPass.push(() => {
              earMode = true;
              paint();
              earMode = false;
            });
          if (moving) drawSpeedArcs(ctx, dy, vel, alpha);
          if (alive) drawIdle(ctx, b.animal, i, dy, time, front * alpha, bf >= 0);
          if (fl || hp) ctx.restore();
      };
      const sorted = [...p.blocks].sort((a, b) => a.stackIndex - b.stackIndex);
      sorted.filter((b) => !b.fly && !b.hop?.top).forEach(drawBlock);
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      earPass.forEach((f) => f());
      // Volo: l'uccello in aria passa sopra a tutto il totem
      sorted.filter((b) => b.fly || b.hop?.top).forEach(drawBlock);
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
      // rune di luce sui giunti allineati (sopra le teste); lampo quando il legame si chiude
      const bonds = p.bonds ?? [];
      const groups = jointGroups(bonds);
      bonds.forEach((bd, j) => {
        const g = groups[j];
        if (!bd || g === null) return;
        const fx = p.effects.find((e) => (e.kind === 'fire' ? j === 0 : e.pos + 1 === j));
        const pop = bd === 2 && fx && fx.age < 520 && !reduced ? fx.age / 520 : 0;
        drawRune(ctx, CAM_H - blockBaseYOf(SLIM_DIMS, j), g, time, bd === 1, j, pop, reduced);
      });
    },
  });

  // ombre sul terreno (dietro a tutto il resto)
  shadows.forEach((fn) => fn());
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(0, CAM_H + 4, 92, 20, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  objs.sort((a, b) => b.depth - a.depth);
  for (const o of objs) o.draw();

  // effetti magici sopra a tutto, nello spazio del mondo
  const S = SPRITE_UNITS;
  const env: FxEnv = {
    ctx,
    sx,
    cw: Math.round(width * dpr),
    ch: Math.round(height * dpr),
    halfW,
    top,
    bottom,
    tw: TILE_W * (S / TILE_H),
    S,
    headY: (i) => CAM_H - blockBaseYOf(SLIM_DIMS, i) - S * 0.5,
    jointY: (i) => CAM_H - blockBaseYOf(SLIM_DIMS, i),
    blocks: Math.max(1, p.blocks.length),
    fire,
    reduced,
    eyes: eyeSpots,
  };
  let shake = 0;
  for (const e of p.effects) shake = Math.max(shake, e.kind === 'glue' ? drawGlue(env, e.id, e.pos, e.age) : e.kind === 'fly' ? drawFlight(env, e.id, e.bird as Bird, e.from ?? e.pos, e.pos, e.age) : e.kind === 'balzo' ? drawBalzo(env, e.hopper as Hopper, e.pos, e.age) : drawFireFx(env, e.id, e.age));
  if (p.victoryAge !== null) shake = Math.max(shake, drawVictoryFx(env, p.victoryAge, time));
  if (p.ambient) drawAmbientFx(env, time);
  return shake;
}
