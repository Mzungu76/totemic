/**
 * Ricerca a due squadre con alpha-beta.
 *
 * - 2 giocatori: negamax classico (somma zero).
 * - 3-6 giocatori: ricerca "paranoid" (Sturtevant & Korf): il giocatore radice
 *   assume che tutti gli avversari cooperino contro di lui. Scelta motivata:
 *   l'esito è vinto/perso per ciascuno, quindi la coalizione è il caso peggiore
 *   realistico; riduce il gioco a due squadre e permette la potatura alpha-beta,
 *   che Max-n non consente. Il prezzo è un gioco a volte troppo prudente.
 *
 * Valori nell'intervallo [-1, 1] dal punto di vista della radice.
 * Iterative deepening + tabella di trasposizione + ordinamento delle mosse.
 */
import { WIN_CODE, childrenOf, type Child, type CompactRules } from './compact';
import { estimateMoverWin } from './evaluation';
import { orderMoves } from './moveOrdering';

export interface SearchLimits {
  maxDepth: number;
  maxNodes: number;
  deadline?: number;
}

export interface SearchResult {
  best: Child | null;
  value: number;
  depthReached: number;
  nodes: number;
  /** Valori delle mosse alla radice all'ultima profondità completata. */
  rootValues: Map<number, number>;
}

interface TTEntry {
  depth: number;
  value: number;
  flag: 0 | 1 | 2; // 0 esatto, 1 limite inferiore, 2 limite superiore
  best?: number;
}

class Budget {
  nodes = 0;
  private limits: SearchLimits;
  constructor(limits: SearchLimits) {
    this.limits = limits;
  }
  exceeded(): boolean {
    if (this.nodes > this.limits.maxNodes) return true;
    if (this.limits.deadline !== undefined && (this.nodes & 255) === 0 && Date.now() > this.limits.deadline) return true;
    return false;
  }
}

class Abort extends Error {}

/**
 * players = numero di giocatori; ply 0 = radice. In paranoid, a ogni ply il
 * giocatore di turno è (ply mod players): 0 = radice (max), gli altri min.
 */
export function teamSearch(rootCode: number, players: number, rules: CompactRules, limits: SearchLimits): SearchResult {
  const tt = new Map<string, TTEntry>();
  const budget = new Budget(limits);
  let best: Child | null = null;
  let bestValue = -Infinity;
  let depthReached = 0;
  let rootValues = new Map<number, number>();
  const rootKids = childrenOf(rootCode, rules);
  if (rootKids.length === 0) return { best: null, value: -1, depthReached: 0, nodes: 0, rootValues };

  const leaf = (code: number, ply: number): number => {
    // Stima per chi muove in `code`, convertita nel punto di vista della radice.
    const p = estimateMoverWin(code, players, rules);
    const moverIsRoot = ply % players === 0;
    if (players === 2) return moverIsRoot ? 2 * p - 1 : 1 - 2 * p;
    // Paranoid: per la radice conta solo la propria vittoria.
    if (moverIsRoot) return 2 * p - 1;
    // Probabilità che vinca la radice se muove un avversario: stima uniforme del resto.
    const rootP = (1 - p) / (players - 1);
    return 2 * rootP - 1;
  };

  const search = (code: number, depth: number, ply: number, alpha: number, beta: number): number => {
    budget.nodes++;
    if (budget.exceeded()) throw new Abort();
    const maximizing = ply % players === 0;
    if (depth === 0) return leaf(code, ply);
    const key = `${code}:${ply % players}`;
    const e = tt.get(key);
    if (e && e.depth >= depth) {
      if (e.flag === 0) return e.value;
      if (e.flag === 1 && e.value >= beta) return e.value;
      if (e.flag === 2 && e.value <= alpha) return e.value;
    }
    const kids = orderMoves(childrenOf(code, rules), rules, e?.best);
    if (kids.length === 0) return leaf(code, ply);
    const a0 = alpha;
    const b0 = beta;
    let value = maximizing ? -Infinity : Infinity;
    let bestChild: number | undefined;
    for (const k of kids) {
      let v: number;
      if (k.child === WIN_CODE) {
        // Chi muove completa il Totem. Il segnale decade con la profondità per preferire vittorie rapide.
        v = maximizing ? 1 - ply * 0.001 : -1 + ply * 0.001;
      } else {
        v = search(k.child, depth - 1, ply + 1, alpha, beta);
      }
      if (maximizing ? v > value : v < value) {
        value = v;
        bestChild = k.child;
      }
      if (maximizing) alpha = Math.max(alpha, value);
      else beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    const flag: 0 | 1 | 2 = value <= a0 ? 2 : value >= b0 ? 1 : 0;
    tt.set(key, { depth, value, flag, best: bestChild });
    return value;
  };

  for (let depth = 1; depth <= limits.maxDepth; depth++) {
    try {
      const values = new Map<number, number>();
      let iterBest: Child | null = null;
      let iterValue = -Infinity;
      const ordered = orderMoves(rootKids, rules, best?.child);
      for (const k of ordered) {
        const v = k.child === WIN_CODE ? 1 : search(k.child, depth - 1, 1, -Infinity, Infinity);
        values.set(k.child, v);
        if (v > iterValue) {
          iterValue = v;
          iterBest = k;
        }
      }
      best = iterBest;
      bestValue = iterValue;
      rootValues = values;
      depthReached = depth;
      if (iterValue >= 0.99) break; // vittoria forzata trovata
    } catch (err) {
      if (err instanceof Abort) break;
      throw err;
    }
  }
  return { best, value: bestValue, depthReached, nodes: budget.nodes, rootValues };
}
