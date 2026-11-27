/**
 * Makoka del giorno: un totem a metà partita in cui TOCCA A TE e hai una vittoria forzata. Ogni giorno (data UTC) è lo stesso
 * per tutti: il totem esce da un generatore con seme e il solutore esatto garantisce che la soluzione ci sia, che la prima
 * mossa vincente sia una sola e che servano esattamente `moves` mosse con il gioco migliore. La difficoltà segue il giorno
 * della settimana: lunedì facile, domenica la più lunga.
 */
import { createRng } from '../model/rng';
import { botMove, groupInfo, isFinished, legalMoves, solve, turnGroup, winningMoves, type IMove } from './model';

export interface Puzzle {
  /** Numero progressivo (1 = 25 novembre 2026). */
  id: number;
  dateKey: string;
  /** Orientazioni dei blocchi dalla base alla cima. */
  o: number[];
  blocks: number;
  /** Mosse necessarie a chi gioca bene (le tue). */
  moves: number;
  /** Livello da 1 a 7 (giorno della settimana, lunedì = 1). */
  level: number;
}

const DAY_MS = 86_400_000;
const LAUNCH_DAY = Date.UTC(2026, 10, 25) / DAY_MS;

/** [altezza, mosse per vincere] per giorno della settimana UTC (0 = domenica). */
const PLAN: [number, number][] = [
  [6, 9], // domenica
  [4, 3], // lunedì
  [4, 5],
  [5, 4],
  [5, 6],
  [6, 5],
  [6, 7], // sabato
];

export const dateKeyOf = (d: Date = new Date()): string => d.toISOString().slice(0, 10);
const dayOf = (dateKey: string): number => Date.parse(`${dateKey}T00:00:00Z`) / DAY_MS;
export const puzzleNumber = (dateKey: string): number => Math.round(dayOf(dateKey) - LAUNCH_DAY) + 1;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Quante mosse vincenti ha chi muove (la mossa che chiude subito conta). */
export function winningFirstMoves(o: readonly number[]): number {
  return legalMoves(o).filter((m) => {
    const n = turnGroup(o, m);
    return isFinished(n) || !solve(n).win;
  }).length;
}

/** Dal 28 novembre 2026 la mossa vincente non può essere quella «ovvia»: un solo scatto che allinea in un colpo il blocco sotto e quello sopra. */
export const NO_OBVIOUS_FROM = '2026-11-28';

/** La mossa vincente allinea la testa sia con il blocco sotto sia con quello sopra (nel cerchio è la gemma mezza ciano e mezza arancione). */
export function winnerAlignsBoth(o: readonly number[]): boolean {
  return winningMoves(o).some((m) => {
    const g = groupInfo(o, m.pos);
    return m.steps === g.below && m.steps === g.above;
  });
}

export function puzzleFor(dateKey: string): Puzzle {
  const day = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
  const [blocks, moves] = PLAN[day];
  const rng = createRng(hash(`makoka-${dateKey}`));
  for (let i = 0; i < 50_000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    if (isFinished(o) || o[0] === 0) continue;
    const r = solve(o);
    if (!r.win || (r.plies + 1) / 2 !== moves) continue;
    if (winningFirstMoves(o) !== 1) continue;
    if (dateKey >= NO_OBVIOUS_FROM && winnerAlignsBoth(o)) continue;
    return { id: puzzleNumber(dateKey), dateKey, o, blocks, moves, level: day === 0 ? 7 : day };
  }
  // non succede con i dati veri (ci sono centinaia di totem per ogni livello): un totem fisso che funziona sempre
  const o = [3, 1, 4, 2];
  return { id: puzzleNumber(dateKey), dateKey, o, blocks: o.length, moves: (solve(o).plies + 1) / 2, level: 1 };
}

/** Stelle: 3 = al primo tentativo e nel numero di mosse giusto; 2 = una delle due cose; 1 = risolto. */
export function starsFor(attempt: number, usedMoves: number, moves: number): 1 | 2 | 3 {
  const perfect = usedMoves <= moves;
  if (attempt === 1 && perfect) return 3;
  return attempt === 1 || perfect ? 2 : 1;
}

/**
 * La linea di gioco perfetta: le mosse di chi risolve (la più rapida tra quelle vincenti) alternate alla difesa più lunga del Maestro.
 * Il primo elemento tocca a chi risolve; l'ultimo è il Makoka.
 */
export function puzzleSolution(start: readonly number[]): IMove[] {
  const out: IMove[] = [];
  let o = [...start];
  let mine = true;
  for (let guard = 0; guard < 80 && !isFinished(o); guard++) {
    let m: IMove;
    if (mine) {
      const ranked = winningMoves(o).map((x) => ({ x, p: isFinished(turnGroup(o, x)) ? 0 : solve(turnGroup(o, x)).plies }));
      m = ranked.sort((a, b) => a.p - b.p)[0].x;
    } else {
      m = botMove(o, 3, () => 0);
    }
    out.push(m);
    o = turnGroup(o, m);
    mine = !mine;
  }
  return out;
}
