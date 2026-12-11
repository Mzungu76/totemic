/**
 * Effetti magici disegnati sul canvas della scena: fulmini che saldano due teste, colonna di fuoco quando la base si lega
 * al Fuoco, tempesta e aurora per la vittoria, braci e scintilla che sale lungo il totem nella pagina iniziale.
 * Tutto è calcolato dal tempo trascorso (nessuno stato), con numeri casuali riproducibili: gli stessi a ogni fotogramma,
 * così i fulmini cambiano forma a scatti (come un vero fulmine) e non tremolano a ogni disegno.
 */
import { BALZO_TILE, balzoFxMs, balzoLandMs, balzoShake, balzoSpecies, type Hopper } from './balzo';
import { FLIGHT_FX_MS, FLIGHT_MS, LANDING, flightPose, owlEyes, owlNight, type Bird, type EyeSpot } from './flight';

export interface FxEnv {
  ctx: CanvasRenderingContext2D;
  /** Pixel CSS per unità del mondo. */
  sx: number;
  /** Larghezza/altezza del canvas in pixel del dispositivo. */
  cw: number;
  ch: number;
  /** Riquadro visibile in unità del mondo. */
  halfW: number;
  top: number;
  bottom: number;
  /** Larghezza di uno sprite e altezza di una testa (unità del mondo). */
  tw: number;
  S: number;
  /** y del mondo del centro della testa i e del giunto sopra la testa i. */
  headY: (i: number) => number;
  jointY: (i: number) => number;
  blocks: number;
  fire: { x: number; y: number; s: number };
  reduced: boolean;
  /** Gufo in volo: dove sono i suoi occhi adesso (li calcola il disegno della testa). */
  eyes?: readonly EyeSpot[];
}

const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function glow(env: FxEnv, x: number, y: number, r: number, rgb: string, a: number) {
  if (!(r > 0) || !(a > 0)) return;
  const { ctx } = env;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function flash(env: FxEnv, a: number) {
  if (!(a > 0.01)) return;
  const { ctx } = env;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(235,242,255,${Math.min(0.55, a)})`;
  ctx.fillRect(0, 0, env.cw, env.ch);
  ctx.restore();
}

function ring(env: FxEnv, x: number, y: number, t: number, rx: number, ry: number, rgb: string, wPx: number) {
  if (t <= 0 || t >= 1) return;
  const { ctx } = env;
  ctx.save();
  ctx.lineWidth = (wPx * (1 - t)) / env.sx;
  ctx.strokeStyle = `rgba(${rgb},${1 - t})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * (0.2 + t), ry * (0.2 + t), 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** Scintille che schizzano da un punto: posizione e vita calcolate dal tempo. */
function sparks(env: FxEnv, seed: string, n: number, x: number, y: number, speed: number, ageS: number, rgb: string) {
  if (env.reduced) return;
  const { ctx } = env;
  const r = rng(hash(seed));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = r() * TAU;
    const s = speed * (0.3 + r() * 0.7);
    const max = 0.6 + r() * 0.8;
    const rad = (1.4 + r() * 1.8) / env.sx;
    if (ageS > max) continue;
    const u = ageS / max;
    const px = x + Math.cos(a) * s * ageS;
    const py = y + Math.sin(a) * s * ageS - 20 * ageS + 90 * ageS * ageS * 0.5;
    glow(env, px, py, rad * 5, rgb, (1 - u) * 0.5);
    ctx.fillStyle = `rgba(255,248,215,${1 - u})`;
    ctx.beginPath();
    ctx.arc(px, py, rad * (1 - u) + 0.2 / env.sx, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Un fulmine a scatti: spezzata ricavata per spostamento dei punti medi, con rami. */
function bolt(env: FxEnv, seed: string, x1: number, y1: number, x2: number, y2: number, power: number, alpha: number) {
  if (env.reduced || !(alpha > 0.02)) return;
  const { ctx, sx } = env;
  const r = rng(hash(seed));
  let pts: [number, number][] = [
    [x1, y1],
    [x2, y2],
  ];
  let d = Math.hypot(x2 - x1, y2 - y1) * 0.22 * power;
  for (let k = 0; k < 6; k++) {
    const next: [number, number][] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      const o = (r() * 2 - 1) * d;
      next.push([(a[0] + b[0]) / 2 - (dy / l) * o, (a[1] + b[1]) / 2 + (dx / l) * o], b);
    }
    pts = next;
    d *= 0.55;
  }
  const trace = (p: [number, number][]) => {
    ctx.beginPath();
    p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  const passes: [number, string][] = [
    [12, `rgba(120,90,255,${0.2 * alpha})`],
    [6, `rgba(150,190,255,${0.5 * alpha})`],
    [2.6, `rgba(240,247,255,${alpha})`],
  ];
  for (const [w, c] of passes) {
    ctx.lineWidth = (w * power) / sx;
    ctx.strokeStyle = c;
    trace(pts);
  }
  const ang = Math.atan2(y2 - y1, x2 - x1);
  for (let j = 4; j < pts.length - 4; j += 9 + Math.floor(r() * 8)) {
    const s = pts[j];
    const a = ang + (r() * 2.2 - 1.1);
    const len = (30 + r() * 60) * power / sx;
    const e: [number, number] = [s[0] + Math.cos(a) * len, s[1] + Math.sin(a) * len];
    const m: [number, number] = [(s[0] + e[0]) / 2 + (r() - 0.5) * 12 / sx, (s[1] + e[1]) / 2 + (r() - 0.5) * 12 / sx];
    ctx.lineWidth = (1.8 * power) / sx;
    ctx.strokeStyle = `rgba(195,218,255,${0.8 * alpha})`;
    trace([s, m, e]);
  }
  ctx.restore();
}

/** I fulmini cambiano forma ogni ~45 ms e hanno brevi vuoti, come una scarica vera. */
const strobe = (ageMs: number, on: number) => ageMs < on && Math.floor(ageMs / 33) % 3 !== 2;
const frameKey = (ageMs: number) => Math.floor(ageMs / 45);

/** Due teste si incollano: fulmini sul giunto, lampo, onde d'urto, scintille. Restituisce lo scuotimento in pixel. */
export function drawGlue(env: FxEnv, id: string, pos: number, ageMs: number): number {
  if (ageMs > 1500) return 0;
  const { ctx, tw, S } = env;
  const jy = env.jointY(pos + 1);
  const t = ageMs / 1000;
  ctx.save();
  if (strobe(ageMs, 500)) {
    const a = 1 - ageMs / 500;
    bolt(env, `${id}-a${frameKey(ageMs)}`, -tw * 0.42, jy - S * 0.3, tw * 0.42, jy + S * 0.3, 1.1, a);
    bolt(env, `${id}-b${frameKey(ageMs)}`, tw * 0.42, jy - S * 0.3, -tw * 0.42, jy + S * 0.3, 1, a);
    bolt(env, `${id}-c${frameKey(ageMs)}`, 0, jy - S * 0.42, tw * 0.06, jy + S * 0.42, 1, a);
  }
  ctx.globalCompositeOperation = 'lighter';
  glow(env, 0, jy, tw * 1.1 * clamp01(t * 4), '170,190,255', Math.max(0, 0.5 - t * 0.45));
  ring(env, 0, jy, clamp01(t / 0.9), tw * 1.3, tw * 0.38, '200,220,255', 8);
  ring(env, 0, jy, clamp01((t - 0.12) / 0.9), tw * 1.05, tw * 0.3, '255,225,140', 4.5);
  ctx.restore();
  sparks(env, `${id}-s`, 42, 0, jy, tw * 2.4, t, '255,235,170');
  flash(env, 0.8 * (1 - ageMs / 220));
  return env.reduced ? 0 : Math.max(0, 6 * (1 - ageMs / 380));
}

/** La base si incolla al Fuoco: scarica dal totem, colonna di fuoco che sale e si dissolve, anelli di calore, braci. */
export function drawFireFx(env: FxEnv, id: string, ageMs: number): number {
  if (ageMs > 2400) return 0;
  const { ctx, fire, tw, S } = env;
  const t = ageMs / 1000;
  const fx = fire.x;
  const fy = fire.y - 14 * fire.s;
  if (strobe(ageMs, 380)) bolt(env, `${id}-f${frameKey(ageMs)}`, 0, env.headY(0) + S * 0.15, fx, fy - 24 * fire.s, 1.1, 1 - ageMs / 380);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rise = ease(t / 0.55);
  const fade = 1 - ease((t - 1.3) / 1.0);
  const h = S * 2.1 * rise * fade;
  if (h > 2) {
    // colonna fatta di aloni sovrapposti che si assottigliano verso l'alto: nessun bordo netto, ondeggia come una fiamma
    const M = 16;
    for (let j = 0; j < M; j++) {
      const q = j / (M - 1);
      const sway = env.reduced ? 0 : Math.sin(t * 9 + q * 4) * tw * 0.07 * q;
      const rad = tw * (0.34 * Math.pow(1 - q, 0.8) + 0.05) * fade;
      const y = fy - h * q;
      glow(env, fx + sway, y, rad * 1.7, '255,120,40', 0.2 * (1 - q * 0.6));
      glow(env, fx + sway, y, rad, '255,190,80', 0.34 * (1 - q * 0.5));
      if (q < 0.75) glow(env, fx + sway, y + rad * 0.2, rad * 0.55, '255,244,200', 0.4 * (1 - q / 0.75));
    }
  }
  glow(env, fx, fy - S * 0.2, tw * 1.5, '255,150,60', 0.42 * (1 - t / 2.4));
  ring(env, fx, fy + 6 * fire.s, clamp01(t / 1.0), tw * 2.3, tw * 0.6, '255,170,70', 7);
  ring(env, fx, fy + 6 * fire.s, clamp01((t - 0.15) / 1.0), tw * 1.7, tw * 0.45, '255,226,140', 4);
  ctx.restore();
  sparks(env, `${id}-e`, 60, fx, fy - 20 * fire.s, tw * 2.6, t, '255,175,70');
  flash(env, 0.6 * (1 - ageMs / 220));
  return env.reduced ? 0 : Math.max(0, 5 * (1 - ageMs / 380));
}

/** Vittoria: cielo che si oscura, quattro fulmini sulla cima, poi aurora e teste che si accendono dal basso. */
export function drawVictoryFx(env: FxEnv, ageMs: number, time: number): number {
  const { ctx, tw, S, halfW, top } = env;
  const t = ageMs / 1000;
  const tipY = env.headY(env.blocks - 1) - S * 0.45;
  let shake = 0;
  // tempesta
  if (t < 3.4) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(8,10,30,${0.5 * Math.min(1, t * 2) * (1 - ease((t - 2.6) / 0.8))})`;
    ctx.fillRect(0, 0, env.cw, env.ch);
    ctx.restore();
  }
  [0.3, 0.9, 1.35, 2.0].forEach((st, i) => {
    const d = t - st;
    if (d < 0 || d > 0.24) return;
    const ms = d * 1000;
    if (strobe(ms, 240) || ms < 50) {
      const sideX = (i % 2 ? 1 : -1) * tw * (0.9 + (i % 3) * 0.15);
      bolt(env, `win${i}-${frameKey(ms)}`, sideX, top - 20, 0, tipY, 1.4, 1 - ms / 240);
    }
    if (ms < 70) flash(env, 0.9 * (1 - ms / 70));
    if (!env.reduced) shake = Math.max(shake, 8 * (1 - ms / 240));
    sparks(env, `win-s${i}`, 36, 0, tipY, tw * 2.6, d, '225,232,255');
  });
  // dopo la tempesta: raggi d'oro, aurora, teste che si accendono a ondata
  if (t > 2.3) {
    const m = t - 2.3;
    const f = ease(m / 0.8);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const rgb = b === 1 ? '120,255,200' : '170,140,255';
      const y0 = top + S * (0.15 + b * 0.2);
      const g = ctx.createLinearGradient(0, top, 0, top + S * 1.6);
      g.addColorStop(0, `rgba(${rgb},0)`);
      g.addColorStop(1, `rgba(${rgb},${0.24 * f})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-halfW - 10, top - 10);
      for (let x = -halfW - 10; x <= halfW + 10; x += 12) ctx.lineTo(x, y0 + Math.sin(x / (tw * 0.55) + (env.reduced ? 0 : time / 900) + b) * S * 0.11);
      ctx.lineTo(halfW + 10, top - 10);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < env.blocks; i++) {
      const l = m - i * 0.18;
      if (l <= 0) continue;
      const ph = (l / 0.9) % 1;
      const a = ph < 0.35 ? ph / 0.35 : 1 - (ph - 0.35) / 0.65;
      glow(env, 0, env.headY(i), tw * 0.95, '255,220,120', 0.42 * a * f);
    }
    ctx.restore();
    if (!env.reduced) {
      const r = rng(hash(`wp${Math.floor(time / 120)}`));
      sparks(env, `wp${Math.floor(time / 700)}`, 10, (r() - 0.5) * tw, env.headY(Math.floor(r() * env.blocks)), tw * 0.4, (time % 700) / 700 * 0.9, '255,226,130');
    }
  }
  return shake;
}

/** Pagina iniziale: braci che salgono dal fuoco e, ogni tanto, una scintilla d'oro che risale il totem e sveglia gli occhi. */
export function drawAmbientFx(env: FxEnv, time: number): void {
  if (env.reduced) return;
  const { ctx, fire, tw, S } = env;
  const fx = fire.x;
  const fy = fire.y - 20 * fire.s;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(env, fx, fy - 10 * fire.s, tw * 1.1, '255,170,70', 0.2 + 0.04 * Math.sin(time / 190));
  // braci: ognuna ha il suo ritmo e a ogni giro riparte da un punto diverso
  for (let i = 0; i < 26; i++) {
    const r0 = rng(hash(`ember${i}`));
    const life = 1600 + r0() * 1600;
    const cyc = time / life + r0();
    const c = Math.floor(cyc);
    const u = cyc - c;
    const r = rng(hash(`ember${i}-${c}`));
    const x = fx + (r() - 0.5) * tw * 0.22 + Math.sin(u * 7 + i) * 4 / env.sx + (r() - 0.5) * tw * 0.3 * u;
    const y = fy - u * (S * (0.6 + r() * 0.9)) * (0.9 + 0.3 * r());
    const a = Math.sin(Math.PI * u);
    const rad = (1.4 + r() * 1.6) / env.sx;
    glow(env, x, y, rad * 5, '255,210,100', a * 0.45);
    ctx.fillStyle = `rgba(255,246,200,${a * 0.95})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  // scintilla che sale lungo il totem
  const PERIOD = 7000;
  const DUR = 2400;
  const lt = time % PERIOD;
  if (lt < DUR + 500) {
    const u = clamp01(lt / DUR);
    const y0 = fire.y - 30 * fire.s;
    const y1 = env.headY(env.blocks - 1) - S * 0.35;
    const y = y0 + (y1 - y0) * ease(u);
    const wob = Math.sin(u * 30) * 3 / env.sx;
    glow(env, wob, y, 14 / env.sx, '255,226,140', 0.9);
    ctx.fillStyle = 'rgba(255,250,225,1)';
    ctx.beginPath();
    ctx.arc(wob, y, 3.6 / env.sx, 0, TAU);
    ctx.fill();
    for (let k = 1; k < 14; k++) glow(env, Math.sin((u - k * 0.012) * 30) * 3 / env.sx, y + (k * 7) / env.sx, (3.2 - k * 0.2 > 0 ? (3.2 - k * 0.2) * 2.6 : 0) / env.sx, '255,215,120', 0.5 - k * 0.035);
    for (let i = 0; i < env.blocks; i++) {
      const hy = env.headY(i);
      const reach = (fire.y - 30 * fire.s - hy) / (fire.y - 30 * fire.s - (y1));
      const near = Math.max(0, 1 - Math.abs(y - hy) / (S * 0.55));
      if (near > 0) {
        glow(env, -tw * 0.1, hy - S * 0.07, S * 0.2, '255,225,120', near * 0.55);
        glow(env, tw * 0.1, hy - S * 0.07, S * 0.2, '255,225,120', near * 0.55);
      }
      if (u >= reach && u < 1) glow(env, 0, hy, tw * 0.6, '255,210,110', Math.max(0, 1 - (u - reach) * 5) * 0.2);
    }
    if (lt > DUR) glow(env, 0, y1, tw * 0.9 * (1 - (lt - DUR) / 500), '255,235,160', Math.max(0, 0.6 - ((lt - DUR) / 500) * 0.6));
  }
  ctx.restore();
}

// ───────────────────────── Volo: aquila e gufo ─────────────────────────

/** Scossone dell'aquila all'atterraggio (pixel, poi si spegne in ~0,3 s). 0 = niente scossone. */
export const EAGLE_SHAKE = 4;

/** Una piuma: foglia allungata con la sua costola. */
function feather(env: FxEnv, x: number, y: number, rot: number, len: number, fill: string, stem: string) {
  const { ctx } = env;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, -len / 2);
  ctx.quadraticCurveTo(len * 0.32, -len * 0.1, 0, len / 2);
  ctx.quadraticCurveTo(-len * 0.32, -len * 0.1, 0, -len / 2);
  ctx.fill();
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(0.6, len * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, -len * 0.42);
  ctx.lineTo(0, len * 0.62);
  ctx.stroke();
  ctx.restore();
}

/** Lampo a stella (quattro punte) per il riflesso del sole. */
function glint(env: FxEnv, x: number, y: number, r: number, a: number) {
  if (!(a > 0.01) || !(r > 0)) return;
  const { ctx } = env;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(env, x, y, r * 0.9, '255,220,140', 0.55 * a);
  ctx.fillStyle = `rgba(255,250,225,${a})`;
  for (const rot of [0, Math.PI / 2]) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.07, rot, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Volo: gli effetti attorno all'uccello che scende (la testa la disegna la scena, con la stessa traiettoria).
 * Aquila: luce calda, scia di vento e piume dorate, riflesso del sole in cima, onda d'urto e scossone all'atterraggio.
 * Gufo: al decollo buio fondo su tutto, il gufo gira la faccia verso chi guarda e gli si accendono gli occhi; nel buio si vedono
 * le piume chiare e la polvere di luna, nebbia all'atterraggio; poi gli occhi si spengono e la luce torna piano.
 * Restituisce lo scuotimento in pixel.
 */
export function drawFlight(env: FxEnv, id: string, bird: Bird, from: number, to: number, ageMs: number): number {
  const T = FLIGHT_FX_MS[bird];
  if (!bird || ageMs > T) return 0;
  const { ctx, tw, S } = env;
  const D = FLIGHT_MS[bird];
  const landMs = LANDING[bird] * D;
  const top = env.blocks - 1;
  const at = (ms: number) => {
    const p = env.reduced ? null : flightPose(bird, from, to, top, Math.min(D - 1, Math.max(0, ms)));
    return p ? { x: p.x * tw, y: env.headY(p.idx), air: p.air } : { x: 0, y: env.headY(to), air: 0 };
  };
  // velo: entra in 0,25 s ed esce negli ultimi 0,6 s
  const veil = clamp01(ageMs / 250) * clamp01((T - ageMs) / 600);
  const b = at(ageMs);
  const q = (ageMs - landMs) / 1000; // tempo dall'atterraggio (s), negativo in volo
  const landY = env.headY(to);
  if (env.reduced) {
    // senza animazioni: solo un bagliore del suo colore dove si posa
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(env, 0, landY, tw * 0.9, bird === 'eagle' ? '255,200,90' : '170,190,255', 0.45 * clamp01(1 - ageMs / 900));
    ctx.restore();
    return 0;
  }
  const r = rng(hash(`${id}-${bird}`));
  if (bird === 'eagle') {
    // luce calda su tutta la scena, più forte attorno all'aquila
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(255,150,40,${0.1 * veil})`;
    ctx.fillRect(0, 0, env.cw, env.ch);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(env, b.x, b.y, tw * 1.15, '255,190,80', 0.32 * veil * (0.35 + 0.65 * b.air));
    // scia di vento: tre linee parallele dietro all'aquila, solo mentre corre
    if (ageMs < landMs + 40) {
      ctx.lineCap = 'round';
      for (let k = 0; k < 10; k++) {
        const t1 = ageMs - k * 26;
        const t2 = t1 - 26;
        if (t2 < 0) break;
        const p1 = at(t1);
        const p2 = at(t2);
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const l = Math.hypot(dx, dy);
        if (l < tw * 0.04) continue;
        const nx = -dy / l;
        const ny = dx / l;
        const a = (1 - k / 10) * 0.75 * Math.min(1, l / (tw * 0.12));
        for (const o of [-0.3, 0, 0.3]) {
          const ox = nx * o * tw * 0.6;
          const oy = ny * o * tw * 0.6;
          ctx.strokeStyle = `rgba(255,236,190,${a * (o === 0 ? 0.55 : 0.9)})`;
          ctx.lineWidth = (o === 0 ? 5 : 2.4) / env.sx;
          ctx.beginPath();
          ctx.moveTo(p1.x + ox, p1.y + oy);
          ctx.lineTo(p2.x + ox, p2.y + oy);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    // riflesso del sole quando si ferma in cima
    const tA = 450;
    const ag = 1 - Math.abs(ageMs - tA) / 200;
    if (ag > 0) glint(env, b.x + tw * 0.22, b.y - S * 0.32, tw * 0.7 * ag, ag);
    // piume dorate che si staccano in volo e cadono girando
    for (let k = 0; k < 14; k++) {
      const ts = r() * landMs * 0.95;
      const life = 900 + r() * 600;
      const drift = (r() - 0.5) * tw * 1.1;
      const ph = r() * TAU;
      const len = tw * (0.16 + r() * 0.08);
      const u = (ageMs - ts) / life;
      if (u < 0 || u >= 1) continue;
      const p0 = at(ts);
      const t = (ageMs - ts) / 1000;
      const a = (1 - u) * veil;
      feather(env, p0.x + drift * t + Math.sin(t * 5 + ph) * tw * 0.08, p0.y + S * (0.25 * t + 0.45 * t * t), ph + t * 3.2, len, `rgba(255,198,82,${a})`, `rgba(150,88,20,${a})`);
    }
    // atterraggio: onda d'urto sul posto, scintille e un lampo caldo
    if (q >= 0) {
      const iy = landY + S * 0.3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(env, 0, landY, tw * 1.2 * clamp01(q * 5), '255,200,100', Math.max(0, 0.5 - q * 0.6));
      ring(env, 0, iy, clamp01(q / 0.55), tw * 1.7, tw * 0.45, '255,214,120', 8);
      ring(env, 0, iy, clamp01((q - 0.09) / 0.6), tw * 1.3, tw * 0.34, '255,246,200', 4.5);
      ctx.restore();
      sparks(env, `${id}-s`, 30, 0, landY, tw * 2.3, q, '255,196,90');
      if (q < 0.2) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(255,232,170,${0.38 * (1 - q / 0.2)})`;
        ctx.fillRect(0, 0, env.cw, env.ch);
        ctx.restore();
      }
      return Math.max(0, EAGLE_SHAKE * (1 - q / 0.32));
    }
    return 0;
  }
  // ── gufo ──
  // al decollo scende il buio su tutta la scena, gufo compreso: restano solo un alone appena accennato, gli occhi, le piume e la
  // polvere di luna; la luce torna piano quando è di nuovo al suo posto
  const night = owlNight(ageMs);
  if (night > 0.01) {
    ctx.fillStyle = `rgba(3,5,22,${0.88 * night})`;
    ctx.fillRect(-env.halfW - tw, env.top - S, env.halfW * 2 + tw * 2, env.bottom - env.top + S * 2);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(env, b.x, b.y, tw * 0.8, '120,140,255', 0.13 * night * (0.4 + 0.6 * b.air));
  // polvere di luna lungo la scia: puntini che brillano e scendono piano
  for (let k = 0; k < 44; k++) {
    const ts = r() * landMs;
    const life = 700 + r() * 500;
    const jx = (r() - 0.5) * tw * 0.5;
    const jy = (r() - 0.5) * S * 0.5;
    const ph = r() * TAU;
    const rad = tw * (0.018 + r() * 0.022);
    const u = (ageMs - ts) / life;
    if (u < 0 || u >= 1) continue;
    const p0 = at(ts);
    const tw2 = 0.55 + 0.45 * Math.sin(ageMs / 70 + ph);
    const a = (1 - u) * tw2 * veil * 0.75;
    const px = p0.x + jx;
    const py = p0.y + jy + (S * 0.3 * (ageMs - ts)) / 1000;
    glow(env, px, py, rad * 4, '180,200,255', 0.45 * a);
    ctx.fillStyle = `rgba(240,246,255,${a})`;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // piume chiare che scendono lente, ondeggiando (si vedono nel buio)
  for (let k = 0; k < 12; k++) {
    const ts = r() * landMs * 0.9;
    const life = 1500 + r() * 700;
    const ph = r() * TAU;
    const len = tw * (0.15 + r() * 0.07);
    const u = (ageMs - ts) / life;
    if (u < 0 || u >= 1) continue;
    const p0 = at(ts);
    const t = (ageMs - ts) / 1000;
    const sw = Math.sin(t * 2.3 + ph);
    const a = Math.min(1, (1 - u) * 1.4) * veil;
    const fx = p0.x + sw * tw * 0.2;
    const fy = p0.y + S * 0.32 * t;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(env, fx, fy, len * 0.9, '170,185,255', 0.22 * a * night);
    ctx.restore();
    feather(env, fx, fy, sw * 0.8, len, `rgba(236,234,255,${a})`, `rgba(130,130,180,${a})`);
  }
  // atterraggio morbido: uno sbuffo di nebbia ai lati
  if (q >= 0) {
    const fq = clamp01(q / 1.1);
    for (let k = 0; k < 8; k++) {
      const s = k % 2 ? 1 : -1;
      const off = (0.25 + (k >> 1) * 0.18) * tw;
      glow(env, s * (off + fq * tw * 0.6), landY + S * 0.3 - fq * S * 0.12 * (k >> 1), tw * (0.22 + 0.45 * fq), '205,215,255', 0.26 * (1 - fq) * veil);
    }
  }
  // gli occhi accesi, dove sono adesso nel disegno del gufo (seguono la testa che gira e si piega)
  const eyes = owlEyes(ageMs);
  if (eyes.glow > 0.01) {
    for (const sp of env.eyes ?? []) {
      const e = eyes.glow * sp.w;
      if (e < 0.01) continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(env, sp.x, sp.y, sp.rx * 5.5, '255,180,50', 0.55 * e);
      glow(env, sp.x, sp.y, sp.rx * 1.8, '255,235,150', 0.6 * e * eyes.open);
      ctx.restore();
      ctx.fillStyle = `rgba(255,206,64,${e})`;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.rx, sp.ry * eyes.open, sp.rot, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(16,10,4,${e})`;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, sp.rx * 0.42, sp.ry * 0.5 * eyes.open, sp.rot, 0, TAU);
      ctx.fill();
      if (eyes.open > 0.5) {
        ctx.fillStyle = `rgba(255,255,255,${0.9 * e})`;
        ctx.beginPath();
        ctx.arc(sp.x - sp.rx * 0.3, sp.y - sp.ry * 0.3, sp.rx * 0.17, 0, TAU);
        ctx.fill();
      }
    }
  }
  return 0;
}


/**
 * Balzo: gli effetti dell'atterraggio (la testa e le sue ombre le disegna la scena, con la stessa posa): nuvolette di polvere,
 * anello d'impatto, alone dorato del Puma, sassi dell'Orso. Restituisce lo scuotimento in pixel (Bisonte e Orso).
 */
export function drawBalzo(env: FxEnv, animal: Hopper, to: number, ageMs: number): number {
  if (env.reduced || ageMs > balzoFxMs(animal)) return 0;
  const q = ageMs - balzoLandMs(animal);
  if (q <= 0) return 0;
  const sp = balzoSpecies(animal);
  const { ctx, tw } = env;
  const k = tw / BALZO_TILE; // px del disegno di riferimento → unità del mondo
  const feetY = env.headY(to) + env.S * 0.38;
  ctx.save();
  if (sp.glow) {
    const t = clamp01(q / 760);
    ctx.globalCompositeOperation = 'lighter';
    glow(env, 0, feetY - 10 * k, 65 * k * (0.4 + 1.1 * t), '255,214,120', 0.6 * (1 - t) * Math.min(1, t * 6));
    ctx.globalCompositeOperation = 'source-over';
  }
  if (sp.ring) {
    const t = q / 540;
    ring(env, 0, feetY - 4 * k, t, sp.ring * 0.5 * k * 1.5, sp.ring * 0.5 * k * 1.5 * 0.34, '240,210,122', 3);
  }
  const d = sp.dust;
  for (let i = 0; i < d.n; i++) {
    const side = d.n > 1 ? (i / (d.n - 1)) * 2 - 1 : 0;
    const t = (q - i * 18) / 560;
    if (t <= 0 || t >= 1) continue;
    const a = 0.55 * (t < 0.18 ? t / 0.18 : 1 - (t - 0.18) / 0.82);
    const r = ((d.size * (0.35 + (1.5 + Math.abs(side) * 0.3 - 0.35) * t)) / 2) * k;
    glow(env, (side * 14 + side * d.spread * t) * k, feetY - (d.up + Math.abs(side) * 4) * t * k, r, '236,224,196', a);
  }
  for (let i = 0; i < sp.stones; i++) {
    const side = sp.stones > 1 ? (i / (sp.stones - 1)) * 2 - 1 : 0;
    const t = (q - 10) / 640;
    if (t <= 0 || t >= 1) continue;
    const x = (side * 10 + side * 62 * t) * k;
    const y = feetY + (-6 + 26 * t - (38 + Math.abs(side) * 8) * 4 * t * (1 - t)) * k;
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = '#6b5238';
    ctx.fillRect(x - 4.5 * k, y - 4.5 * k, 9 * k, 9 * k);
  }
  ctx.restore();
  return balzoShake(animal, ageMs);
}
