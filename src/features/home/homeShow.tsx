/**
 * La vetrina della home: il totem si muove da solo, in un ciclo di circa 39 secondi, con pause tra un evento e l'altro.
 *  1. l'Aquila fa un giro completo da sola;
 *  2. Puma e Gufo girano insieme, allineati;
 *  3. le Magie con i loro effetti scenici: Sonno sul Gufo, Rabbia sul Lupo, Rabbia con i fulmini sul Bisonte;
 *  4. tutte le teste sopra la base fanno un giro, con la base ferma sul Fuoco.
 * Le rotazioni usano la stessa curva della partita; con «riduci animazioni» il totem resta fermo.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DISPLAY_BLOCKS } from '../../components/CampStage';
import { EFFECT_SRC, type EffectKind } from '../../components/EffectIcon';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { useTweenedAngles } from '../incastro/motion';

const N = 6;
const STEP_MS = 528; // velocità «normale» delle rotazioni
const ALL_LOCKED = [true, true, true, true, true, true];
const IDENTITY = [0, 1, 2, 3, 4, 5];

export interface MagicShot {
  kind: EffectKind;
  pos: number;
  /** Inizio (performance.now) e durata in ms. */
  t0: number;
  dur: number;
  /** Rabbia con i fulmini al posto delle onde d'urto. */
  storm?: boolean;
}

type Step =
  | { at: number; spin: number[]; unlock: number[]; glue: number[] }
  | { at: number; magic: EffectKind; pos: number; storm?: boolean };

/** Il copione (secondi dall'inizio del ciclo). Posizioni dal basso: 0 Orso … 5 Aquila. */
const SCRIPT: Step[] = [
  { at: 2.0, spin: [5], unlock: [5], glue: [4] },
  { at: 7.0, spin: [3, 4], unlock: [3, 5], glue: [2, 4] },
  { at: 12.5, magic: 'sleep', pos: 4 },
  { at: 19.5, magic: 'rage', pos: 2 },
  // in app ci sono solo Sonno e Rabbia: la seconda Rabbia arriva con i fulmini
  { at: 26.5, magic: 'rage', pos: 1, storm: true },
  { at: 33.5, spin: [1, 2, 3, 4, 5], unlock: [1], glue: [0] },
];
/** Durata del giro completo: tra un evento e l'altro qualche secondo di quiete. */
const CYCLE = 39;
const MAGIC_MS = 2600;
const SPIN_SETTLE_MS = 900;

interface ShowState {
  o: number[];
  locked: boolean[];
  effects: SceneEffect[];
  magic: { kind: EffectKind; pos: number } | null;
  shot: MagicShot | null;
}

const INITIAL: ShowState = { o: [0, 0, 0, 0, 0, 0], locked: ALL_LOCKED, effects: [], magic: null, shot: null };

/** Blocchi, giunti e effetti della vetrina, aggiornati dal copione. `on` = false: totem fermo. */
export function useHomeShow(on: boolean) {
  const [st, setSt] = useState<ShowState>(INITIAL);
  useEffect(() => {
    if (!on) return;
    let timers: number[] = [];
    let gen = 0;
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const cycle = () => {
      gen++;
      const g = gen;
      for (const s of SCRIPT) {
        const at = s.at * 1000;
        if ('spin' in s) {
          later(at, () =>
            setSt((p) => ({ ...p, o: p.o.map((v, i) => (s.spin.includes(i) ? v + N : v)), locked: p.locked.map((l, i) => (s.unlock.includes(i) ? false : l)) })),
          );
          later(at + SPIN_SETTLE_MS, () =>
            setSt((p) => ({ ...p, locked: ALL_LOCKED, effects: s.glue.map((pos) => ({ id: `${g}-${s.at}-${pos}`, kind: 'glue' as const, pos })) })),
          );
          later(at + SPIN_SETTLE_MS + 1200, () => setSt((p) => ({ ...p, effects: [] })));
        } else {
          later(at, () => setSt((p) => ({ ...p, magic: { kind: s.magic, pos: s.pos }, shot: { kind: s.magic, pos: s.pos, t0: performance.now(), dur: MAGIC_MS, storm: s.storm } })));
          later(at + MAGIC_MS, () => setSt((p) => ({ ...p, magic: null, shot: null })));
        }
      }
      later(CYCLE * 1000, () => {
        timers = [];
        // gli scatti fatti sono giri interi: gli angoli continuano a crescere, la vista è la stessa
        cycle();
      });
    };
    cycle();
    return () => timers.forEach((t) => clearTimeout(t));
  }, [on]);

  const cur = on ? st : INITIAL;
  const angles = useTweenedAngles(IDENTITY, cur.o, on ? STEP_MS : 0);
  const blocks: RenderBlock[] = useMemo(
    () =>
      DISPLAY_BLOCKS.map((b, i) => {
        const m = cur.magic?.pos === i ? cur.magic : null;
        return { ...b, angle: angles[i], asleep: m?.kind === 'sleep', angry: m?.kind === 'rage' };
      }),
    [angles, cur.magic],
  );
  return { blocks, locked: cur.locked, effects: cur.effects, shot: cur.shot };
}

// ───────────────────────── effetti scenici delle Magie ─────────────────────────

const COL: Record<EffectKind, [number, number, number]> = { sleep: [154, 140, 255], rage: [255, 80, 50], fear: [80, 220, 255] };
const rnd = (s: number) => {
  const x = Math.sin(s * 9301.7) * 43758.5453;
  return x - Math.floor(x);
};
const medals: Partial<Record<EffectKind, HTMLImageElement>> = {};
const medal = (k: EffectKind) => {
  if (!medals[k] && typeof Image !== 'undefined') {
    const im = new Image();
    im.src = EFFECT_SRC[k];
    medals[k] = im;
  }
  return medals[k];
};

/**
 * Canvas sopra la scena: la scena si scurisce tranne attorno alla testa colpita, poi l'effetto della Magia (polvere di luna e Z,
 * onde d'urto e scintille, oppure lampo e fulmini) e il medaglione che compare grande e si posa vicino al muso.
 * `rect` = riquadro (px) della testa; `shake` muove lo schermo (Rabbia).
 */
export function MagicFx({ shot, width, height, rect, shake }: { shot: MagicShot | null; width: number; height: number; rect: (pos: number) => { left: number; top: number; width: number; height: number }; shake?: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rectRef = useRef(rect);
  const shakeRef = useRef(shake);
  useLayoutEffect(() => {
    rectRef.current = rect;
    shakeRef.current = shake;
  });
  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext('2d');
    if (!cv || !g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr);
    cv.height = Math.round(height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    if (!shot) {
      shakeRef.current?.(0, 0);
      return;
    }
    medal(shot.kind);
    let raf = 0;
    const draw = (now: number) => {
      const u = (now - shot.t0) / 1000;
      const D = shot.dur / 1000;
      g.clearRect(0, 0, width, height);
      if (u >= D) {
        shakeRef.current?.(0, 0);
        return;
      }
      const r = rectRef.current(shot.pos);
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.52;
      const k = r.width / 150; // scala: le misure del mockup valgono per una testa larga 150 px
      const env = Math.min(1, u / 0.3) * Math.min(1, (D - u) / 0.45);
      const col = COL[shot.kind];
      const rgba = (a: number) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
      // la scena si scurisce, la testa colpita resta in luce
      g.fillStyle = shot.kind === 'sleep' ? `rgba(12,8,48,${0.38 * env})` : shot.kind === 'rage' ? `rgba(70,6,0,${0.22 * env})` : `rgba(0,30,50,${0.3 * env})`;
      g.fillRect(0, 0, width, height);
      const vg = g.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.4, width / 2, height / 2, Math.max(width, height) * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, rgba(0.55 * env));
      g.fillStyle = vg;
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = 'destination-out';
      const hole = g.createRadialGradient(cx, cy, 20 * k, cx, cy, 115 * k);
      hole.addColorStop(0, 'rgba(0,0,0,1)');
      hole.addColorStop(0.55, 'rgba(0,0,0,.85)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hole;
      g.fillRect(0, 0, width, height);
      g.globalCompositeOperation = 'lighter';
      const pul = 1 + 0.08 * Math.sin(u * 6);
      const ag = g.createRadialGradient(cx, cy, 10 * k, cx, cy, 150 * k * pul);
      ag.addColorStop(0, rgba(0.38 * env));
      ag.addColorStop(1, rgba(0));
      g.fillStyle = ag;
      g.fillRect(0, 0, width, height);
      let sx = 0;
      let sy = 0;
      if (shot.kind === 'sleep') {
        for (let i = 0; i < 46; i++) {
          const life = (u * (0.25 + rnd(i) * 0.5) + rnd(i + 50)) % 1;
          const x = cx + (rnd(i + 9) - 0.5) * 260 * k + Math.sin(u * 1.5 + i) * 10 * k;
          const y = cy + 90 * k - life * 260 * k;
          g.fillStyle = `rgba(220,210,255,${Math.sin(life * Math.PI) * env * 0.9})`;
          g.beginPath();
          g.arc(x, y, (1 + rnd(i + 3) * 2.2) * Math.max(1, k), 0, 7);
          g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 3; i++) {
          if (u < i * 0.3) continue;
          const life = ((u + i * 0.6) / 1.8) % 1;
          const a = Math.sin(life * Math.PI) * env;
          const x = cx + (70 + life * 40 + Math.sin(life * 6) * 8) * k;
          const y = cy - (20 + life * 120) * k;
          g.font = `${(22 + life * 20) * k}px 'Lilita One', sans-serif`;
          g.lineWidth = 5 * k;
          g.strokeStyle = `rgba(29,43,77,${a})`;
          g.fillStyle = `rgba(255,255,255,${a})`;
          g.strokeText('Z', x, y);
          g.fillText('Z', x, y);
        }
      } else if (shot.kind === 'rage' && !shot.storm) {
        for (let j = 0; j < 3; j++) {
          const v = (u - j * 0.14) / 0.7;
          if (v <= 0 || v >= 1) continue;
          g.strokeStyle = `rgba(255,${120 + j * 40},60,${(1 - v) * 0.9})`;
          g.lineWidth = (10 * (1 - v) + 2) * k;
          g.beginPath();
          g.ellipse(cx, cy, (30 + v * 260) * k, (30 + v * 260) * 0.55 * k, 0, 0, 7);
          g.stroke();
        }
        for (let i = 0; i < 40; i++) {
          const v = (u - rnd(i) * 0.3) / 1.1;
          if (v <= 0 || v >= 1) continue;
          const ang = rnd(i + 7) * 6.283;
          const sp = (120 + rnd(i + 2) * 200) * k;
          g.fillStyle = `rgba(255,${(150 + rnd(i) * 90) | 0},70,${1 - v})`;
          g.beginPath();
          g.arc(cx + Math.cos(ang) * sp * v, cy + Math.sin(ang) * sp * v * 0.7 + 140 * k * v * v, (3 * (1 - v) + 1) * Math.max(1, k), 0, 7);
          g.fill();
        }
        const sh = Math.max(0, 1 - u / 0.7) * 7;
        sx = Math.sin(u * 70) * sh;
        sy = Math.cos(u * 53) * sh * 0.6;
      } else {
        g.globalCompositeOperation = 'source-over';
        const fl = Math.max(0, 1 - u / 0.25);
        g.fillStyle = `rgba(255,225,200,${fl * 0.32})`;
        g.fillRect(0, 0, width, height);
        if ([0, 0.05, 0.1, 0.5, 0.55, 1.3, 1.36].some((t) => u >= t && u < t + 0.06)) {
          g.strokeStyle = 'rgba(255,246,230,.95)';
          g.lineWidth = 3 * Math.max(1, k);
          g.shadowColor = '#ff7a3a';
          g.shadowBlur = 14;
          for (let j = 0; j < 2; j++) {
            let x = cx + (j ? 110 : -110) * k;
            let y = 0;
            g.beginPath();
            g.moveTo(x, y);
            const seed = Math.floor(u * 10) + j * 7;
            for (let s = 1; s <= 8; s++) {
              x += (rnd(seed + s) - 0.5) * 50 * k + (cx - x) * 0.12;
              y += (cy - 30 * k) / 8;
              g.lineTo(x, y);
            }
            g.stroke();
          }
          g.shadowBlur = 0;
        }
        for (let i = 0; i < 26; i++) {
          const life = (u * 1.4 + rnd(i)) % 1;
          g.fillStyle = `rgba(255,190,140,${Math.sin(life * Math.PI) * 0.8 * env})`;
          g.fillRect(cx + (rnd(i + 4) - 0.5) * 240 * k, cy - 60 * k + life * 160 * k, 1.6 * Math.max(1, k), 6 * k);
        }
        sx = Math.sin(u * 120) * 1.6 * env;
      }
      g.globalCompositeOperation = 'source-over';
      shakeRef.current?.(sx, sy);
      // medaglione: compare grande accanto alla testa e si posa piccolo vicino al muso
      const im = medals[shot.kind];
      if (im && im.complete && im.naturalWidth) {
        let s: number;
        let x: number;
        let y: number;
        let a = 1;
        if (u < 0.45) {
          const v = u / 0.45;
          s = 120 * (v < 0.7 ? (v / 0.7) * 1.2 : 1.2 - ((v - 0.7) / 0.3) * 0.2);
          x = cx + 92 * k;
          y = cy - 6 * k;
          a = Math.min(1, v * 3);
        } else if (u < 0.9) {
          const v = (u - 0.45) / 0.45;
          const e = v * v * (3 - 2 * v);
          s = 120 - 76 * e;
          x = cx + (92 - 8 * e) * k;
          y = cy + (-6 + 4 * e) * k;
        } else {
          s = 44;
          x = cx + 84 * k;
          y = cy - 2 * k;
          a = Math.min(1, (D - u) / 0.3);
        }
        s *= k;
        g.globalAlpha = a;
        g.shadowColor = rgba(1);
        g.shadowBlur = 22;
        g.drawImage(im, x - s / 2, y - s / 2, s, s);
        g.shadowBlur = 0;
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      shakeRef.current?.(0, 0);
    };
  }, [shot, width, height]);
  return <canvas ref={ref} className="n-fx" aria-hidden style={{ width, height }} data-testid="home-magic" data-kind={shot?.kind ?? ''} />;
}
