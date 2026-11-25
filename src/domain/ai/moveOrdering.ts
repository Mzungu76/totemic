import { WIN_CODE, hasImmediateWin, type Child } from './compact';

/**
 * Ordinamento per la potatura alpha-beta: mossa dalla tabella di trasposizione,
 * vittorie immediate, mosse che non lasciano vittorie immediate, poi mosse corte.
 */
export function orderMoves(kids: readonly Child[], ttBest?: number): Child[] {
  const score = (c: Child): number => {
    if (ttBest !== undefined && c.child === ttBest) return -1e6;
    if (c.child === WIN_CODE) return -1e5;
    return (hasImmediateWin(c.child) ? 1000 : 0) + c.newLocks * 10 + c.steps;
  };
  return [...kids].sort((a, b) => score(a) - score(b));
}
