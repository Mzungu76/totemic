/** Ultima configurazione di partita, per "Rivincita" e per precompilare il setup. */
import type { BotLevel } from '../domain';
import { readJSON, writeJSON } from './localStorage';

export interface SeatConfig {
  type: 'human' | 'bot';
  name: string;
  avatarKey: string;
  botLevel: BotLevel;
}

export interface MatchConfig {
  seats: SeatConfig[];
  variant: 'base' | 'single';
}

const KEY = 'totem.lastSetup.v1';

export const DEFAULT_MATCH: MatchConfig = {
  seats: [
    { type: 'human', name: 'Tu', avatarKey: 'sun', botLevel: 2 },
    { type: 'bot', name: 'Esploratore', avatarKey: 'wolf', botLevel: 2 },
  ],
  variant: 'base',
};

export function loadLastSetup(): MatchConfig {
  const c = readJSON<MatchConfig | null>(KEY, null);
  if (!c || !Array.isArray(c.seats) || c.seats.length < 2 || c.seats.length > 6) return DEFAULT_MATCH;
  return c;
}

export function saveLastSetup(c: MatchConfig) {
  return writeJSON(KEY, c);
}
