/**
 * Animali vivi: piccole animazioni a riposo sulle teste del totem, solo con la testa ferma e girata verso di noi.
 * Battito di ciglia e pose (fotogrammi disegnati, vedi `blinkFrame` e `poseFrame`): l'Aquila batte le ali, il Gufo drizza
 * o abbassa i ciuffi, Lupo, Puma e Orso scattano con un orecchio. Poi, disegnati qui: luccichio negli occhi (tutti), occhi che brillano al buio (Gufo, Puma), fiato nel freddo della notte (Lupo, Bisonte, Orso)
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
/**
 * Battito di ciglia: quale fotogramma mostrare ora (-1 = occhi aperti, 0 = socchiusi, 1 = chiusi). Ogni testa batte ogni
 * 4-7 secondi con i suoi tempi (socchiusi 50 ms, chiusi 80 ms, socchiusi 60 ms); ogni tanto un doppio battito.
 */
export function blinkFrame(i: number, time: number): number {
  const period = 4200 + hash(i + 1) * 3000;
  const t = time + hash(i + 7) * period;
  const ph = t % period;
  const one = (q: number) => (q < 0 ? -1 : q < 50 ? 0 : q < 130 ? 1 : q < 190 ? 0 : -1);
  const f = one(ph);
  if (f >= 0) return f;
  return hash(i * 13 + Math.floor(t / period)) > 0.65 ? one(ph - 300) : -1;
}

/** Tessere dell'atlante delle pose (scripts/art/importPose.py): 0 e 1. */
export const POSE_TILES: Record<string, [string, string]> = { eagle: ['ali alzate', 'ali abbassate'], owl: ['ciuffi alzati', 'ciuffi abbassati'], wolf: ['orecchio sinistro', 'orecchio destro'], puma: ['orecchio sinistro', 'orecchio destro'], bear: ['orecchio sinistro', 'orecchio destro'] };

/** Sequenza di fotogrammi: [fino a (ms), tessera] in ordine; -1 = posa normale. */
type Seq = [number, number][];
const at0 = (seq: Seq, q: number) => {
  for (const [end, f] of seq) if (q < end) return f;
  return -1;
};
/** Aquila: due colpi d'ala (su, giù, su, giù), in poco più di mezzo secondo. */
const FLAP: Seq = [[90, 0], [150, -1], [250, 1], [310, -1], [400, 0], [460, -1], [560, 1], [620, -1]];
/** Gufo: drizza i ciuffi due volte, oppure li abbassa per un attimo come chi si rilassa. */
const PERK: Seq = [[120, 0], [200, -1], [320, 0]];
const RELAX: Seq = [[900, 1]];

/**
 * Posa del momento per un animale (-1 = normale, altrimenti la tessera dell'atlante delle pose). Ogni testa ha il suo ritmo
 * (ogni 5-10 secondi) e ogni volta sceglie a caso, sempre uguale per lo stesso istante: orecchio, doppio scatto, ciuffi su o giù.
 */
export function poseFrame(animal: string, i: number, time: number): number {
  if (!(animal in POSE_TILES)) return -1;
  const period = (animal === 'eagle' ? 7200 : animal === 'owl' ? 6400 : 5200) + hash(i + 21) * 3000;
  const t = time + hash(i + 17) * period;
  const q = t % period;
  const r = hash(i * 7 + Math.floor(t / period) * 3 + 1);
  if (animal === 'eagle') return at0(FLAP, q);
  if (animal === 'owl') return at0(r > 0.45 ? PERK : RELAX, q);
  // orecchio: un piccolo scatto (piegato 140 ms), a volte due
  const side = r < 0.5 ? 0 : 1;
  return at0(hash(r * 97) > 0.6 ? [[140, side], [220, -1], [340, side]] : [[140, side]], q);
}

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
export function drawIdle(ctx: CanvasRenderingContext2D, animal: string, i: number, dy: number, time: number, front: number, eyesShut = false) {
  const f = FEATURES[animal];
  if (!f || front <= 0) return;
  // luccichio che attraversa gli occhi (non a occhi chiusi)
  const gp = 3400 + hash(i + 11) * 1800;
  const gph = ((time + hash(i + 5) * gp) % gp) / 520;
  if (gph < 1 && !eyesShut) {
    const a = Math.sin(gph * Math.PI) * front;
    f.eyes.forEach(([ex, ey], k) => {
      const p = at(ex + 5, ey - 6, dy);
      sparkle(ctx, p.x, p.y, 1.4 + 1.2 * Math.sin(gph * Math.PI), a * (k ? 0.85 : 1));
    });
  }
  // occhi che brillano (Gufo, Puma)
  if (f.glow && !eyesShut) {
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

