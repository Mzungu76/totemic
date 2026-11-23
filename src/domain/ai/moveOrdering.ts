import { WIN_CODE, childrenOf, hasImmediateWin, type Child, type CompactRules } from './compact';

/**
 * Ordinamento delle mosse per la potatura alpha-beta:
 * 1. mossa migliore dalla tabella di trasposizione;
 * 2. vittorie immediate;
 * 3. mosse che NON lasciano vittorie immediate al successivo;
 * 4. a parità, mosse che creano meno collegamenti (tengono aperta la partita).
 */
export function orderMoves(kids: readonly Child[], rules: CompactRules, ttBest?: number): Child[] {
  const score = (c: Child): number => {
    if (ttBest !== undefined && c.child === ttBest) return -1e6;
    if (c.child === WIN_CODE) return -1e5;
    const gives = hasImmediateWin(c.child, rules) ? 1000 : 0;
    return gives + c.newLocks * 10 + c.steps * 0.01;
  };
  return [...kids].sort((a, b) => score(a) - score(b));
}

export { childrenOf };
