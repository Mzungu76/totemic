/**
 * Bot della modalità «Volo». L'apertura è quella di sempre, quindi la gioca il bot dell'app (`botSleepMove`). Dopo l'apertura usa il
 * motore del laboratorio, dove la stessa versione («Ufficiale + uccelli in giù») è stata misurata e dove i bot sanno già volare: lo stato
 * dell'app si traduce in quello del laboratorio e la mossa scelta torna indietro. Le mosse sono le stesse nei due motori (verificato nei test).
 */
import { labBotMove, labSearchMove, type LabMove, type LabRules, type LabState } from '../../lab/engine';
import type { IMove, IState } from './model';
import { botSleepMove, inOpening } from './sleep';

/** «Ufficiale + uccelli in giù» del laboratorio: Magie una alla volta, solo gli uccelli scendono, senza limiti. */
export const VOLO_RULES: LabRules = { id: 'volo', name: 'Volo', kind: 'lab', opening: true, shift: 'down', shiftWho: 'birds', shiftBreaks: true, shiftLimit: 0, magic: 3, magicStack: 'one' };

const maskOf = (ps: readonly number[]): number => ps.reduce((m, p) => (p >= 0 ? m | (1 << p) : m), 0);

/** Lo stato dell'app (fuori dall'apertura) come stato del laboratorio. */
export function toLab(s: IState): LabState {
  const sl = s.sleep!;
  return {
    o: [...s.o],
    perm: sl.perm ? [...sl.perm] : s.o.map((_, i) => i),
    opening: inOpening(s),
    cur: s.current,
    ply: 0,
    winner: -1,
    draw: false,
    shifts: [0, 0],
    last: null,
    tok: sl.tok ? [sl.tok[0], sl.tok[1]] : [0, 0],
    fx: maskOf(sl.slept),
    zz: maskOf([sl.sleeper]),
    aa: maskOf([sl.angry ?? -1]),
  };
}

export function fromLab(m: LabMove): IMove {
  if (m.k === 'turn') return { pos: m.pos, steps: m.steps };
  if (m.k === 'sleep') return { pos: m.pos, steps: 0 };
  if (m.k === 'rage') return { pos: m.pos, steps: -1 };
  return { pos: m.from, steps: -4, to: m.to };
}

/** Tempo di riflessione per livello (0 Facile … 3 Maestro): i primi due cercano a profondità fissa, gli altri a tempo. */
const THINK_MS = [0, 0, 400, 1200];

export function voloBotMove(state: IState, level: number, rand: () => number): IMove {
  if (inOpening(state)) return botSleepMove(state, level, rand);
  const s = toLab(state);
  const m = level >= 2 ? labSearchMove(VOLO_RULES, s, THINK_MS[Math.min(3, level)], rand) : labBotMove(VOLO_RULES, s, level + 1, rand);
  return fromLab(m);
}
