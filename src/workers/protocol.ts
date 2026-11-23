import type { BotDecision, BotLevel, BotOptions } from '../domain';

export type BotRequest =
  | { id: number; kind: 'move'; game: string; level: BotLevel; options?: BotOptions }
  | { id: number; kind: 'tournament'; config: TournamentConfig };

export type BotResponse =
  | { id: number; kind: 'move'; decision: BotDecision }
  | { id: number; kind: 'tournament-progress'; done: number; total: number }
  | { id: number; kind: 'tournament'; result: TournamentResult }
  | { id: number; kind: 'error'; message: string };

export interface TournamentConfig {
  levels: BotLevel[];
  games: number;
  variant: 'base' | 'single';
  seed: number;
}

export interface TournamentResult {
  /** Vittorie per posizione nella lista dei livelli. */
  wins: number[];
  games: number;
  avgMoves: number;
  avgRotations: number;
  avgMerges: number;
  firstPlayerWins: number;
  msPerMoveByLevel: Record<number, number>;
}
