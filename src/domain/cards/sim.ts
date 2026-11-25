import type { Bot, Rand } from './bots';
import { createCardGame, type CardRules, type CardStats, type CState } from './model';
import { applyAction } from './rules';

export interface GameResult {
  winner: number | null;
  over: 'won' | 'draw';
  /** Turni giocati (incluse le pesche). */
  turns: number;
  stats: CardStats;
}

/** Gioca una partita con un bot per posto; il posto 0 muove per primo. */
export function playCardGame(bots: Bot[], seed: number, rules: CardRules, onState?: (s: CState) => void): GameResult {
  let s = createCardGame(bots.length, seed, rules);
  const rands: Rand[] = bots.map((_, i) => ({ rng: (Math.imul(seed + 1, 2654435761) + i * 40503) >>> 0 }));
  let guard = 0;
  while (!s.over) {
    if (guard++ > 50_000) throw new Error('Partita senza fine');
    s = applyAction(s, bots[s.current](s, rands[s.current]));
    onState?.(s);
  }
  return { winner: s.winner, over: s.over, turns: s.turn + 1, stats: s.stats };
}
