/**
 * Repository delle partite. L'interfaccia consente in futuro salvataggi cloud o
 * multiplayer (es. Cloudflare Durable Objects) senza toccare UI e motore.
 */
import { deserializeGame, serializeGame, type GameState } from '../domain';
import { readRaw, removeKey, writeRaw, type StorageResult } from './localStorage';

export interface SavedMatch {
  state: GameState;
  savedAt: number;
}

export interface GameRepository {
  loadCurrent(): SavedMatch | null;
  saveCurrent(state: GameState): StorageResult<void>;
  clearCurrent(): void;
}

const KEY = 'totem.currentMatch.v1';

export class LocalGameRepository implements GameRepository {
  loadCurrent(): SavedMatch | null {
    const raw = readRaw(KEY);
    if (!raw) return null;
    try {
      const { savedAt, game } = JSON.parse(raw) as { savedAt: number; game: string };
      return { state: deserializeGame(game), savedAt };
    } catch {
      // Salvataggio corrotto o di una versione incompatibile: lo scartiamo.
      removeKey(KEY);
      return null;
    }
  }
  saveCurrent(state: GameState): StorageResult<void> {
    return writeRaw(KEY, JSON.stringify({ savedAt: Date.now(), game: serializeGame(state) }));
  }
  clearCurrent(): void {
    removeKey(KEY);
  }
}

/** Punto di estensione per il futuro multiplayer: oggi le partite sono solo locali. */
export interface MatchService {
  readonly mode: 'local';
  repository: GameRepository;
}

export const matchService: MatchService = { mode: 'local', repository: new LocalGameRepository() };
