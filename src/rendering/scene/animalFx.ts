/**
 * Animali vivi: piccole animazioni a riposo sulle teste del totem, solo con la testa ferma e girata verso di noi.
 * Luccichio negli occhi (tutti), occhi che brillano al buio (Gufo, Puma), fiato nel freddo della notte (Lupo, Bisonte, Orso)
 * e luce che corre lungo le corna (Bisonte). Si disegnano sopra la testa, sul canvas dell'accampamento.
 */
import { SPRITE_UNITS, TILE_H, TILE_W } from '../sprites/blockSprites';

const K = SPRITE_UNITS / TILE_H;
const TW = TILE_W * K;
const TAU = Math.PI * 2;
/** Punto della tessera frontale (px dell'atlante) → mondo, per una testa disegnata in (-tw/2, dy). */
const at = (px: number, py: number, dy: number) => ({ x: -TW / 2 + px * K, y: dy + py * K });

/** Occhi, naso e corna nella vista frontale (tessera 0, 352×240). */
export const FEATURES: Record<string, { eyes: [number, number][]; nose?: [number, number][]; glow?: string; horns?: [number, number, number, number, number, number][] }> = {
  eagle: { eyes: [[143, 90], [212, 90]] },
  owl: { eyes: [[141, 97], [211, 97]], glow: '255,190,60' },
  puma: { eyes: [[143, 100], [214, 100]], nose: [[176, 142]], glow: '190,255,90' },
  wolf: { eyes: [[150, 112], [207, 112]], nose: [[177, 157]] },
  bison: { eyes: [[145, 112], [208, 112]], nose: [[160, 154], [192, 154]], horns: [[118, 70, 58, 72, 72, 14], [234, 70, 294, 72, 280, 14]] },
  bear: { eyes: [[149, 102], [205, 102]], nose: [[176, 128]] },
};

// ── animazioni ──────────────────────────────────────────────────────────────
const hash = (s: number) => {
  const x = Math.sin(s * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2.2);
  ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 2.2);
  ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 2.2);
  ctx.fill();
  ctx.restore();
}

/**
 * Occhi che luccicano, occhi che brillano al buio, fiato nel freddo, corna che si accendono. `front` (0..1) dice quanto la testa
 * è girata verso di noi: gli effetti si vedono solo di fronte e sfumano mentre la vista cambia. Ogni testa ha i suoi tempi (`i`).
 */
export function drawIdle(ctx: CanvasRenderingContext2D, animal: string, i: number, dy: number, time: number, front: number) {
  const f = FEATURES[animal];
  if (!f || front <= 0) return;
  // luccichio che attraversa gli occhi
  const gp = 3400 + hash(i + 11) * 1800;
  const gph = ((time + hash(i + 5) * gp) % gp) / 520;
  if (gph < 1) {
    const a = Math.sin(gph * Math.PI) * front;
    f.eyes.forEach(([ex, ey], k) => {
      const p = at(ex + 5, ey - 6, dy);
      sparkle(ctx, p.x, p.y, 1.4 + 1.2 * Math.sin(gph * Math.PI), a * (k ? 0.85 : 1));
    });
  }
  // occhi che brillano (Gufo, Puma)
  if (f.glow) {
    const pulse = 0.55 + 0.45 * Math.sin(time / 900 + i);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    f.eyes.forEach(([ex, ey]) => {
      const p = at(ex, ey, dy);
      const r = 11 * K * (animal === 'owl' ? 2.2 : 1.5);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(${f.glow},${0.55 * pulse * front})`);
      g.addColorStop(1, `rgba(${f.glow},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }
  // fiato nel freddo della notte
  if (f.nose && animal !== 'puma') {
    const bp = 3600 + hash(i + 2) * 1400;
    const bt = ((time + hash(i + 9) * bp) % bp) / 1700;
    if (bt < 1) {
      ctx.save();
      f.nose.forEach(([nx, ny], k) => {
        for (let j = 0; j < 5; j++) {
          const q = bt - j * 0.07;
          if (q <= 0 || q >= 1) continue;
          const side = f.nose!.length > 1 ? (k ? 1 : -1) : j % 2 ? 1 : -1;
          const p = at(nx, ny, dy);
          const x = p.x + side * q * 16 * K * 6 + Math.sin(q * 6 + j) * 2;
          const y = p.y + q * 9 * K * 6 - q * q * 10;
          const r = (3 + q * 14) * K * 3.2;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(235,242,255,${0.62 * (1 - q) * front})`);
          g.addColorStop(1, 'rgba(235,242,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, TAU);
          ctx.fill();
        }
      });
      ctx.restore();
    }
  }
  // corna che si accendono dalla base alla punta (Bisonte)
  if (f.horns) {
    const hp = 4200;
    const ht = ((time + i * 900) % hp) / 1300;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    f.horns.forEach(([x0, y0, cx, cy, x1, y1]) => {
      const P = (t: number) => ({ x: (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y: (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1 });
      // bagliore tenue costante
      for (let s = 0; s <= 6; s++) {
        const q = at(P(s / 6).x, P(s / 6).y, dy);
        const r = 9 * K * 2.2;
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        g.addColorStop(0, `rgba(255,230,160,${0.17 * front})`);
        g.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, TAU);
        ctx.fill();
      }
      if (ht < 1) {
        const q = at(P(ht).x, P(ht).y, dy);
        const r = 16 * K * 2.2;
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        const a = Math.sin(ht * Math.PI) * 1 * front;
        g.addColorStop(0, `rgba(255,245,210,${a})`);
        g.addColorStop(0.4, `rgba(255,200,110,${a * 0.5})`);
        g.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, TAU);
        ctx.fill();
        if (ht > 0.85) sparkle(ctx, at(x1, y1, dy).x, at(x1, y1, dy).y, 2.2, (1 - ht) / 0.15 * front);
      }
    });
    ctx.restore();
  }
}

