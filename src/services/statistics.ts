import type { GameState } from '../domain';
import { readJSON, writeJSON } from './localStorage';

export interface GameRecord {
  id: string;
  endedAt: number;
  players: { name: string; type: 'human' | 'bot'; botLevel?: number; color: string; avatarKey: string }[];
  winnerName: string | null;
  winnerType: 'human' | 'bot' | null;
  moves: number;
  rotations: number;
  variant: 'base' | 'single';
}

export interface Statistics {
  version: 1;
  games: GameRecord[];
}

const KEY = 'totem.stats.v1';
const MAX_RECORDS = 200;

export function loadStats(): Statistics {
  const s = readJSON<Statistics>(KEY, { version: 1, games: [] });
  return Array.isArray(s.games) ? s : { version: 1, games: [] };
}

export function recordGame(state: GameState, matchId: string) {
  const stats = loadStats();
  if (stats.games.some((g) => g.id === matchId)) return { ok: true as const, value: undefined };
  const winner = state.players.find((p) => p.id === state.winnerId) ?? null;
  const rec: GameRecord = {
    id: matchId,
    endedAt: Date.now(),
    players: state.players.map((p) => ({ name: p.name, type: p.type, botLevel: p.botLevel, color: p.color, avatarKey: p.avatarKey })),
    winnerName: winner?.name ?? null,
    winnerType: winner?.type ?? null,
    moves: state.moveHistory.length,
    rotations: state.moveHistory.reduce((a, m) => a + m.move.effectiveSteps, 0),
    variant: state.rulesConfig.stopOnFirstLock ? 'single' : 'base',
  };
  stats.games = [rec, ...stats.games].slice(0, MAX_RECORDS);
  return writeJSON(KEY, stats);
}

export function clearStats() {
  return writeJSON(KEY, { version: 1, games: [] });
}

export interface StatsSummary {
  played: number;
  humanWins: number;
  botWins: number;
  avgMoves: number;
  avgRotations: number;
  byName: { name: string; played: number; wins: number }[];
  vsBotLevel: { level: number; played: number; humanWins: number }[];
}

export function summarize(stats: Statistics): StatsSummary {
  const g = stats.games;
  const byName = new Map<string, { played: number; wins: number }>();
  const byLevel = new Map<number, { played: number; humanWins: number }>();
  for (const rec of g) {
    for (const p of rec.players) {
      if (p.type !== 'human') continue;
      const e = byName.get(p.name) ?? { played: 0, wins: 0 };
      e.played++;
      if (rec.winnerName === p.name && rec.winnerType === 'human') e.wins++;
      byName.set(p.name, e);
    }
    const levels = new Set(rec.players.filter((p) => p.type === 'bot').map((p) => p.botLevel ?? 0));
    const hasHuman = rec.players.some((p) => p.type === 'human');
    if (hasHuman) {
      for (const l of levels) {
        const e = byLevel.get(l) ?? { played: 0, humanWins: 0 };
        e.played++;
        if (rec.winnerType === 'human') e.humanWins++;
        byLevel.set(l, e);
      }
    }
  }
  return {
    played: g.length,
    humanWins: g.filter((r) => r.winnerType === 'human').length,
    botWins: g.filter((r) => r.winnerType === 'bot').length,
    avgMoves: g.length ? g.reduce((a, r) => a + r.moves, 0) / g.length : 0,
    avgRotations: g.length ? g.reduce((a, r) => a + r.rotations, 0) / g.length : 0,
    byName: [...byName].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.wins - a.wins || b.played - a.played),
    vsBotLevel: [...byLevel].map(([level, v]) => ({ level, ...v })).sort((a, b) => a.level - b.level),
  };
}
