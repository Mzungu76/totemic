/** Tipi del playtest condivisi fra l'app dei tester e il Worker (solo tipi: niente codice che entri nella build pubblica). */
import type { MatchConfig, MoveRec } from '../online/protocol';

export interface LocalGame {
  clientId: string;
  opponent: 'spirito' | 'locale';
  bot?: 0 | 1 | 2 | 3;
  botLabel?: string;
  botParams?: Record<string, number>;
  appVersion: string;
  /** Sessione di cui si usano le regole (null = regole ufficiali). */
  session: number | null;
  config: MatchConfig;
  starter: 0 | 1;
  moves: MoveRec[];
  /** Ora (ms) di ogni mossa, per i tempi di riflessione. */
  at: number[];
  startedAt: number;
  endedAt: number;
  /** Lasciata a metà (si è usciti dalla partita). */
  abandoned: boolean;
  /** Finita per tempo (orologio dell'allenamento): chi l'ha finito. */
  flagged?: 0 | 1;
}

/** Una sessione aperta del playtest (GET /api/pt/play). */
export interface PtSession {
  id: number;
  name: string;
  note: string;
  rules: MatchConfig;
  endsAt: number | null;
}
