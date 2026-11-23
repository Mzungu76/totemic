/**
 * Solver esatti.
 *
 * Con la regola di progressione (mustCreateLockPerMove = true) ogni mossa
 * aggiunge almeno un collegamento permanente: il grafo delle posizioni è un DAG
 * di profondità ≤ 6 e si risolve con ricorsione memoizzata.
 *
 * - solveTwoPlayer: valore esatto vinto/perso per chi muove (gioco a somma zero),
 *   con distanza dalla fine (vittoria più rapida / sconfitta più lenta).
 * - solveMaxN: N giocatori, Max-n con spareggio uniforme: chi muove massimizza la
 *   propria probabilità di vittoria; tra mosse equivalenti per lui sceglie a caso
 *   in modo uniforme, quindi il valore è la media dei vettori delle mosse pari.
 *   È la formalizzazione più neutra del "re-maker" (kingmaking) nei giochi
 *   multigiocatore a esito vinto/perso.
 *
 * Per la variante senza progresso il grafo ha cicli: retrogradeTwoPlayer usa
 * l'analisi retrograda classica (vinto/perso/patta per ripetizione infinita).
 */
import { WIN_CODE, childrenOf, type CompactRules, NUM_STATES } from './compact';

export interface TwoPlayerValue {
  /** true se chi muove vince con gioco perfetto. */
  win: boolean;
  /** Numero di mosse (semimosse) fino alla fine con gioco perfetto. */
  distance: number;
}

const twoCache = new Map<string, Map<number, TwoPlayerValue>>();

export function solveTwoPlayer(code: number, rules: CompactRules): TwoPlayerValue {
  if (!rules.mustCreateLockPerMove) throw new Error('solveTwoPlayer richiede mustCreateLockPerMove=true (DAG)');
  const key = `${rules.maxStepsPerMove}:${rules.stopOnFirstLock ? 1 : 0}`;
  let memo = twoCache.get(key);
  if (!memo) twoCache.set(key, (memo = new Map()));
  return solve2(code, rules, memo);
}

function solve2(code: number, rules: CompactRules, memo: Map<number, TwoPlayerValue>): TwoPlayerValue {
  const hit = memo.get(code);
  if (hit) return hit;
  let bestWin = Infinity;
  let worstLoss = -1;
  for (const c of childrenOf(code, rules)) {
    if (c.child === WIN_CODE) {
      bestWin = 1;
      break;
    }
    const v = solve2(c.child, rules, memo);
    if (!v.win) bestWin = Math.min(bestWin, v.distance + 1);
    else worstLoss = Math.max(worstLoss, v.distance + 1);
  }
  const res: TwoPlayerValue =
    bestWin !== Infinity ? { win: true, distance: bestWin } : { win: false, distance: Math.max(worstLoss, 0) };
  memo.set(code, res);
  return res;
}

/** Vettore di probabilità di vittoria relativo a chi muove: v[0] = chi muove, v[1] = il successivo, ... */
export type MaxNVector = number[];

const maxNCache = new Map<string, Map<number, MaxNVector>>();
export const MAXN_EPS = 1e-9;

export function solveMaxN(code: number, players: number, rules: CompactRules): MaxNVector {
  if (!rules.mustCreateLockPerMove) throw new Error('solveMaxN richiede mustCreateLockPerMove=true (DAG)');
  const key = `${players}:${rules.maxStepsPerMove}:${rules.stopOnFirstLock ? 1 : 0}`;
  let memo = maxNCache.get(key);
  if (!memo) maxNCache.set(key, (memo = new Map()));
  return solveN(code, players, rules, memo);
}

/** Converte il vettore del figlio (relativo al giocatore successivo) nel vettore relativo a chi muove. */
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

function solveN(code: number, n: number, rules: CompactRules, memo: Map<number, MaxNVector>): MaxNVector {
  const hit = memo.get(code);
  if (hit) return hit;
  let best = -1;
  let acc: number[] = [];
  let count = 0;
  for (const c of childrenOf(code, rules)) {
    const v = c.child === WIN_CODE ? winVector(n) : shiftFromChild(solveN(c.child, n, rules, memo));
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

/**
 * Probabilità esatta che la radice vinca se la radice massimizza e gli avversari
 * scelgono uniformemente a caso tra le mosse distinte. Usata dal livello 5 come
 * criterio secondario: tra mosse equivalenti per Max-n, preferisce quelle che
 * vincono più spesso contro avversari imperfetti.
 * @param offset distanza (in turni) di chi muove dalla radice: 0 = radice.
 */
export function rootWinVsRandom(code: number, players: number, offset: number, rules: CompactRules): number {
  const key = `${players}:${rules.maxStepsPerMove}:${rules.stopOnFirstLock ? 1 : 0}`;
  let memo = randomCache.get(key);
  if (!memo) randomCache.set(key, (memo = new Map()));
  return rwr(code, players, offset, rules, memo);
}

const randomCache = new Map<string, Map<number, number>>();

function rwr(code: number, n: number, offset: number, rules: CompactRules, memo: Map<number, number>): number {
  const k = code * 8 + offset;
  const hit = memo.get(k);
  if (hit !== undefined) return hit;
  const kids = childrenOf(code, rules);
  let v: number;
  if (offset === 0) {
    v = 0;
    for (const c of kids) v = Math.max(v, c.child === WIN_CODE ? 1 : rwr(c.child, n, 1 % n, rules, memo));
  } else {
    v = 0;
    for (const c of kids) v += c.child === WIN_CODE ? 0 : rwr(c.child, n, (offset + 1) % n, rules, memo);
    v /= Math.max(1, kids.length);
  }
  memo.set(k, v);
  return v;
}

export type RetroOutcome = 'win' | 'loss' | 'draw';

/**
 * Analisi retrograda a due giocatori per regole qualsiasi (anche con cicli).
 * Restituisce l'esito per chi muove in ogni stato (indice = code).
 */
export function retrogradeTwoPlayer(rules: CompactRules): RetroOutcome[] {
  const outcome: (RetroOutcome | undefined)[] = new Array(NUM_STATES);
  const parents: number[][] = Array.from({ length: NUM_STATES }, () => []);
  const remaining = new Int32Array(NUM_STATES);
  const queue: number[] = [];
  for (let s = 0; s < NUM_STATES; s++) {
    if (s === WIN_CODE) continue;
    const kids = childrenOf(s, rules);
    remaining[s] = kids.length;
    for (const k of kids) {
      if (k.child === WIN_CODE) {
        if (outcome[s] !== 'win') {
          outcome[s] = 'win';
          queue.push(s);
        }
      } else parents[k.child].push(s);
    }
  }
  while (queue.length) {
    const s = queue.pop()!;
    for (const p of parents[s]) {
      if (outcome[p]) continue;
      if (outcome[s] === 'loss') {
        outcome[p] = 'win';
        queue.push(p);
      } else if (--remaining[p] === 0) {
        outcome[p] = 'loss';
        queue.push(p);
      }
    }
  }
  return Array.from(outcome, (o, i) => (i === WIN_CODE ? 'loss' : (o ?? 'draw')));
}

export function clearSolverCache(): void {
  twoCache.clear();
  maxNCache.clear();
  randomCache.clear();
}
