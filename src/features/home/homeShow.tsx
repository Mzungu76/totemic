/**
 * La vetrina della home: il totem si muove da solo, in un ciclo di circa 39 secondi, con pause tra un evento e l'altro.
 *  1. l'Aquila fa un giro completo da sola;
 *  2. Puma e Gufo girano insieme, allineati;
 *  3. le Magie con i loro effetti scenici: Sonno sul Gufo, Rabbia sul Lupo, Rabbia con i fulmini sul Bisonte;
 *  4. tutte le teste sopra la base fanno un giro, con la base ferma sul Fuoco.
 * Le rotazioni usano la stessa curva della partita; con «riduci animazioni» il totem resta fermo.
 */
import { useEffect, useMemo, useState } from 'react';
import { DISPLAY_BLOCKS } from '../../components/CampStage';
import type { EffectKind } from '../../components/EffectIcon';
import type { MagicShot } from '../../components/MagicFx';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { useTweenedAngles } from '../incastro/motion';

export { MagicFx, type MagicShot } from '../../components/MagicFx';

const N = 6;
const STEP_MS = 528; // velocità «normale» delle rotazioni
const ALL_LOCKED = [true, true, true, true, true, true];
const IDENTITY = [0, 1, 2, 3, 4, 5];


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
