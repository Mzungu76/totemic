/** Torneo bot-vs-bot condiviso tra il worker (laboratorio in-app) e gli script. */
import { applyMove, chooseBotMove, createInitialGame, makeRulesConfig, type Player } from '../domain';
import type { TournamentConfig, TournamentResult } from './protocol';

export function runTournament(cfg: TournamentConfig, onProgress?: (done: number) => void): TournamentResult {
  const rules = makeRulesConfig({ stopOnFirstLock: cfg.variant === 'single' });
  const n = cfg.levels.length;
  const wins = new Array<number>(n).fill(0);
  let moves = 0;
  let rotations = 0;
  let merges = 0;
  let first = 0;
  const time: Record<number, { ms: number; count: number }> = {};
  for (let g = 0; g < cfg.games; g++) {
    // Alternanza delle posizioni: a ogni partita i posti ruotano.
    const shift = g % n;
    const players: Player[] = cfg.levels.map((_, i) => {
      const seatLevel = cfg.levels[(i + shift) % n];
      return { id: `p${(i + shift) % n}`, name: `L${seatLevel}`, type: 'bot', botLevel: seatLevel, avatarKey: 'owl', color: '#000' };
    });
    let s = createInitialGame(cfg.seed + g, players, rules);
    const firstId = s.players[s.currentPlayerIndex].id;
    while (s.status === 'playing') {
      const p = s.players[s.currentPlayerIndex];
      const d = chooseBotMove(s, p.botLevel!, { maxNodes: 60_000, timeBudgetMs: 5_000 });
      const t = (time[p.botLevel!] ??= { ms: 0, count: 0 });
      t.ms += d.elapsedMs;
      t.count++;
      if (!d.move) throw new Error(`Il bot ${p.botLevel} non ha trovato mosse`);
      s = applyMove(s, d.move);
    }
    const winnerSlot = Number(s.winnerId!.slice(1));
    wins[winnerSlot]++;
    if (s.winnerId === firstId) first++;
    moves += s.moveHistory.length;
    rotations += s.moveHistory.reduce((a, m) => a + m.move.effectiveSteps, 0);
    merges += s.moveHistory.reduce((a, m) => a + m.move.merges, 0);
    onProgress?.(g + 1);
  }
  const msPerMoveByLevel: Record<number, number> = {};
  for (const [l, v] of Object.entries(time)) msPerMoveByLevel[Number(l)] = v.ms / v.count;
  return {
    wins,
    games: cfg.games,
    avgMoves: moves / cfg.games,
    avgRotations: rotations / cfg.games,
    avgMerges: merges / Math.max(1, moves),
    firstPlayerWins: first,
    msPerMoveByLevel,
  };
}
