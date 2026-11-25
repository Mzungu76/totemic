/**
 * Effetti magici disegnati sul canvas della scena: fulmini che saldano due teste, colonna di fuoco quando la base si lega
 * al Fuoco, tempesta e aurora per la vittoria, braci e scintilla che sale lungo il totem nella pagina iniziale.
 * Tutto è calcolato dal tempo trascorso (nessuno stato), con numeri casuali riproducibili: gli stessi a ogni fotogramma,
 * così i fulmini cambiano forma a scatti (come un vero fulmine) e non tremolano a ogni disegno.
 */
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
