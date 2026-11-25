/**
 * Solver esatti. Ogni mossa consuma almeno uno scatto verso un allineamento e
 * gli scatti non tornano mai indietro: il grafo delle posizioni è aciclico, con
 * partite di al più 30 mosse. Si risolve con ricorsione memoizzata.
 *
 * - solveTwoPlayer: vinto/perso per chi muove e distanza dalla fine. Coincide con
 *   il teorema di Bouton sul Nim (vince chi muove ⇔ Nim-somma ≠ 0): lo verifica
 *   audit.test.ts su tutte le posizioni, ma il solver non usa la formula.
 * - solveMaxN: N giocatori, Max-n con spareggio uniforme (chi muove massimizza la
 *   propria probabilità di vittoria e sceglie a caso tra mosse per lui equivalenti).
 * - rootWinVsRandom: probabilità che la radice vinca contro avversari casuali,
 *   usata come spareggio dal livello 5 multigiocatore.
 */
import { WIN_CODE, childrenOf } from './compact';

export interface TwoPlayerValue {
  win: boolean;
  distance: number;
}

const twoMemo = new Map<number, TwoPlayerValue>();

export function solveTwoPlayer(code: number): TwoPlayerValue {
  const hit = twoMemo.get(code);
  if (hit) return hit;
  let bestWin = Infinity;
  let worstLoss = -1;
  for (const c of childrenOf(code)) {
    if (c.child === WIN_CODE) {
      bestWin = 1;
      break;
    }
    const v = solveTwoPlayer(c.child);
    if (!v.win) bestWin = Math.min(bestWin, v.distance + 1);
    else worstLoss = Math.max(worstLoss, v.distance + 1);
  }
  const res: TwoPlayerValue = bestWin !== Infinity ? { win: true, distance: bestWin } : { win: false, distance: Math.max(worstLoss, 0) };
  twoMemo.set(code, res);
  return res;
}

/** Vettore relativo a chi muove: v[0] = chi muove, v[1] = il successivo, … */
export type MaxNVector = number[];
export const MAXN_EPS = 1e-9;
const maxNMemo = new Map<number, Map<number, MaxNVector>>();

export function shiftFromChild(v: MaxNVector): MaxNVector {
  const n = v.length;
  const out = new Array<number>(n);
  for (let k = 0; k < n; k++) out[(k + 1) % n] = v[k];
  return out;
}

export function winVector(players: number): MaxNVector {
  const v = new Array<number>(players).fill(0);
  v[0] = 1;
  return v;
}

export function solveMaxN(code: number, players: number): MaxNVector {
  let memo = maxNMemo.get(players);
  if (!memo) maxNMemo.set(players, (memo = new Map()));
  return solveN(code, players, memo);
}

function solveN(code: number, n: number, memo: Map<number, MaxNVector>): MaxNVector {
  const hit = memo.get(code);
  if (hit) return hit;
  let best = -1;
  let acc: number[] = [];
  let count = 0;
  for (const c of childrenOf(code)) {
    const v = c.child === WIN_CODE ? winVector(n) : shiftFromChild(solveN(c.child, n, memo));
    if (v[0] > best + MAXN_EPS) {
      best = v[0];
      acc = [...v];
      count = 1;
    } else if (Math.abs(v[0] - best) <= MAXN_EPS) {
      for (let k = 0; k < n; k++) acc[k] += v[k];
      count++;
    }
  }
  const res = acc.map((x) => x / count);
  memo.set(code, res);
  return res;
}

const randomMemo = new Map<string, number>();

/**
 * Probabilità esatta che la radice vinca se la radice massimizza e gli avversari
 * scelgono uniformemente a caso. offset = turni di distanza di chi muove dalla radice.
 */
export function rootWinVsRandom(code: number, players: number, offset: number): number {
  const k = `${players}:${code}:${offset}`;
  const hit = randomMemo.get(k);
  if (hit !== undefined) return hit;
  const kids = childrenOf(code);
  let v = 0;
  if (offset === 0) {
    for (const c of kids) v = Math.max(v, c.child === WIN_CODE ? 1 : rootWinVsRandom(c.child, players, 1 % players));
  } else {
    for (const c of kids) v += c.child === WIN_CODE ? 0 : rootWinVsRandom(c.child, players, (offset + 1) % players);
    v /= Math.max(1, kids.length);
  }
  randomMemo.set(k, v);
  return v;
}

export function clearSolverCache(): void {
  twoMemo.clear();
  maxNMemo.clear();
  randomMemo.clear();
}
