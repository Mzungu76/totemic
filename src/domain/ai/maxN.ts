/**
 * Max-n a profondità limitata (Luckhardt & Irani) per il livello 3 multigiocatore:
 * ogni giocatore massimizza la propria componente del vettore di valori.
 * Alle foglie usa la stima euristica. Nessuna potatura (Max-n non la ammette in
 * modo efficace), quindi la profondità resta bassa.
 */
import { WIN_CODE, childrenOf, type Child, type CompactRules } from './compact';
import { estimateVector } from './evaluation';
import { shiftFromChild, winVector } from './exactSolver';

export interface MaxNResult {
  best: Child | null;
  vector: number[];
  nodes: number;
  rootVectors: Map<number, number[]>;
}

export function maxNSearch(rootCode: number, players: number, rules: CompactRules, depth: number): MaxNResult {
  let nodes = 0;
  const rec = (code: number, d: number): number[] => {
    nodes++;
    if (d === 0) return estimateVector(code, players, rules);
    const kids = childrenOf(code, rules);
    if (kids.length === 0) return estimateVector(code, players, rules);
    let best: number[] | null = null;
    for (const k of kids) {
      const v = k.child === WIN_CODE ? winVector(players) : shiftFromChild(rec(k.child, d - 1));
      if (!best || v[0] > best[0]) best = v;
    }
    return best!;
  };
  const rootVectors = new Map<number, number[]>();
  let best: Child | null = null;
  let bestVec: number[] = [];
  for (const k of childrenOf(rootCode, rules)) {
    const v = k.child === WIN_CODE ? winVector(players) : shiftFromChild(rec(k.child, depth - 1));
    rootVectors.set(k.child, v);
    if (!best || v[0] > bestVec[0]) {
      best = k;
      bestVec = v;
    }
  }
  return { best, vector: bestVec, nodes, rootVectors };
}
