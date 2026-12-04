/**
 * Effetti sulle teste del totem disegnati sul canvas dell'accampamento: la scia delle rotazioni veloci e le rune di luce
 * sui giunti allineati (al posto dei vecchi collari gialli).
 */
import { SPRITE_UNITS, TILE_H, TILE_W } from '../sprites/blockSprites';

const K = SPRITE_UNITS / TILE_H;
const TW = TILE_W * K;
const TAU = Math.PI * 2;

// ── velocità delle teste (scatti al secondo) ─────────────────────────────────
// una mappa per canvas: due scene aperte insieme non si mescolano le velocità
const speeds = new WeakMap<CanvasRenderingContext2D, Map<string, { a: number; t: number; v: number }>>();
/**
 * Velocità di rotazione di una testa, stimata dagli angoli dei fotogrammi successivi (smorzata). Se l'angolo non è cambiato
 * da pochissimo (il canvas ridisegna più spesso di quanto React aggiorni gli angoli) si tiene la velocità di prima.
 */
export function speedOf(ctx: CanvasRenderingContext2D, key: string, angle: number, time: number): number {
  let m = speeds.get(ctx);
  if (!m) speeds.set(ctx, (m = new Map()));
  const p = m.get(key);
  if (p && angle === p.a && time - p.t < 90) return p.v;
  let v = 0;
  if (p) {
    const dt = time - p.t;
    const raw = dt > 0 && dt < 200 ? ((angle - p.a) / dt) * 1000 : 0;
    v = p.v * 0.35 + raw * 0.65;
    if (Math.abs(v) < 0.05) v = 0;
  }
  m.set(key, { a: angle, t: time, v });
  return v;
}

/** Scia della rotazione: archi di luce che girano attorno alla testa nel verso del moto (più lunghi e chiari quanto più gira veloce). */
export function drawSpeedArcs(ctx: CanvasRenderingContext2D, dy: number, v: number, alpha = 1) {
  const s = Math.min(1, Math.abs(v) / 7);
  if (s < 0.1 || alpha <= 0) return;
  const dir = Math.sign(v);
  const cy = dy + SPRITE_UNITS * 0.55;
  const rx = TW * 0.36;
  const ry = SPRITE_UNITS * 0.2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const yy = cy + (k - 1) * SPRITE_UNITS * 0.22;
    const span = 0.9 + s * 1.3;
    const a0 = Math.PI / 2 - (dir * span) / 2 + dir * 0.2 * k;
    const g = ctx.createLinearGradient(-rx, yy, rx, yy);
    g.addColorStop(dir > 0 ? 0 : 1, 'rgba(255,240,200,0)');
    g.addColorStop(0.5, `rgba(255,244,210,${0.95 * s})`);
    g.addColorStop(dir > 0 ? 1 : 0, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = (3.4 - k * 0.7) * (0.6 + s);
    ctx.beginPath();
    ctx.ellipse(0, yy, rx * (1 + k * 0.06), ry, 0, a0, a0 + dir * span, dir < 0);
    ctx.stroke();
  }
  ctx.restore();
}

// ── rune degli allineamenti ──────────────────────────────────────────────────
/** Colori dei gruppi di teste allineate (dal basso); il Fuoco è arancio. */
const GROUP_COLORS = ['110,235,220', '190,170,255', '255,214,90', '255,140,110'];
export const FIRE_GROUP = 'F';
export const groupColor = (g: number | typeof FIRE_GROUP) => (g === FIRE_GROUP ? '255,170,70' : GROUP_COLORS[g % GROUP_COLORS.length]);

/**
 * Gruppo di ogni giunto a partire dai segni (`bonds[i]` > 0: il giunto sotto il blocco i è allineato). Le teste unite fanno un
 * gruppo con un colore; la catena che parte dalla base allineata al Fuoco prende il colore del Fuoco.
 */
export function jointGroups(bonds: readonly number[]): (number | typeof FIRE_GROUP | null)[] {
  const head: (number | typeof FIRE_GROUP | null)[] = [];
  let next = 0;
  return bonds.map((b, i) => {
    if (!b) {
      head[i] = null;
      return null;
    }
    if (i === 0) return (head[0] = FIRE_GROUP);
    const g = head[i - 1] ?? next++;
    head[i - 1] = g;
    head[i] = g;
    return g;
  });
}

/**
 * Runa di luce su un giunto: un rombo col cuore chiaro e un alone del colore del gruppo. Provvisoria (apertura): solo il
 * contorno tratteggiato, senza luce. `pop` (0..1) è il lampo di quando il legame si chiude.
 */
export function drawRune(ctx: CanvasRenderingContext2D, jy: number, g: number | typeof FIRE_GROUP, time: number, provisional: boolean, seed: number, pop = 0, reduced = false) {
  const col = groupColor(g);
  const r = SPRITE_UNITS * (provisional ? 0.085 : 0.11) * (1 + 0.45 * Math.sin(Math.PI * pop));
  const pulse = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(time / 480 + seed);
  ctx.save();
  ctx.translate(0, jy);
  if (!provisional) {
    ctx.globalCompositeOperation = 'lighter';
    const halo = r * (3.2 + 2.4 * pop);
    const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, halo);
    gl.addColorStop(0, `rgba(${col},${Math.min(1, 0.55 + 0.3 * pulse + 0.5 * pop)})`);
    gl.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(0, 0, halo, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.8, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.8, 0);
  ctx.closePath();
  ctx.fillStyle = provisional ? 'rgba(29,19,13,.55)' : `rgb(${col})`;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = provisional ? `rgba(${col},.9)` : '#1d130d';
  if (provisional) ctx.setLineDash([2, 1.6]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!provisional) {
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
