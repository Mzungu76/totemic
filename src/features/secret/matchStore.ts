/**
 * Impostazione e partita in corso. L'impostazione si ricorda tra una partita e l'altra; la partita in corso è un
 * GameConnection (oggi locale con bot, domani anche remoto: l'interfaccia non vede la differenza).
 */
import { LocalConnection } from '../../client/localConnection';
import type { GameConnection } from '../../client/connection';
import { roundsFor } from '../../domain/secret/model';
import type { SeatConfig } from '../../online/protocol';
import { readJSON, writeJSON } from '../../services/localStorage';

/** Livelli dei bot mostrati ai giocatori → livello del motore. */
export const BOT_LEVELS = [
  { name: 'Cucciolo', level: 1, hint: 'Muove a caso' },
  { name: 'Cacciatore', level: 2, hint: 'Pensa solo ai suoi punti' },
  { name: 'Segugio', level: 3, hint: 'Deduce le identità' },
  { name: 'Volpe', level: 5, hint: 'Deduce e bluffa' },
] as const;

export interface SeatSetup {
  name: string;
  kind: 'human' | 'bot';
  /** Indice in BOT_LEVELS. */
  botLevel: number;
}

export interface MatchSetup {
  /** 'identity': ognuno riceve una testa segreta. 'bet': si punta su una testa durante la partita. */
  mode: 'identity' | 'bet';
  players: number;
  seats: SeatSetup[];
  /** Ritmo dei bot: 0 lento, 1 normale, 2 veloce. */
  pace: number;
}

/** Moltiplicatore della pausa dei bot per ritmo. */
export const PACES = [
  { name: 'Lento', mult: 1.5 },
  { name: 'Normale', mult: 1 },
  { name: 'Veloce', mult: 0.6 },
] as const;

const KEY = 'totem.matchSetup.v1';
const BOT_NAMES = ['Volpe Rossa', 'Segugio', 'Cacciatore', 'Cucciolo', 'Gufo Saggio', 'Luna'];

export function defaultSetup(): MatchSetup {
  return {
    mode: 'identity',
    players: 4,
    pace: 1,
    seats: [
      { name: 'Tu', kind: 'human', botLevel: 2 },
      { name: BOT_NAMES[0], kind: 'bot', botLevel: 3 },
      { name: BOT_NAMES[1], kind: 'bot', botLevel: 2 },
      { name: BOT_NAMES[2], kind: 'bot', botLevel: 1 },
      { name: BOT_NAMES[3], kind: 'bot', botLevel: 0 },
      { name: BOT_NAMES[4], kind: 'bot', botLevel: 2 },
    ],
  };
}

export function loadSetup(): MatchSetup {
  const d = defaultSetup();
  const saved = readJSON<Partial<MatchSetup>>(KEY, {});
  const seats = d.seats.map((s, i) => ({ ...s, ...(saved.seats?.[i] ?? {}) }));
  const players = Math.min(6, Math.max(2, saved.players ?? d.players));
  return { mode: saved.mode === 'bet' ? 'bet' : 'identity', players, seats, pace: Math.min(PACES.length - 1, Math.max(0, saved.pace ?? d.pace)) };
}

export function saveSetup(s: MatchSetup): void {
  writeJSON(KEY, s);
}

export function seatConfigs(setup: MatchSetup): SeatConfig[] {
  return setup.seats.slice(0, setup.players).map((s, i) => ({
    name: s.name.trim() || (s.kind === 'human' ? `Giocatore ${i + 1}` : BOT_NAMES[i % BOT_NAMES.length]),
    kind: s.kind,
    level: s.kind === 'bot' ? BOT_LEVELS[s.botLevel]?.level ?? 3 : undefined,
  }));
}

/** Almeno una persona: con zero umani non c'è nulla da giocare. */
export function setupValid(setup: MatchSetup): boolean {
  return setup.seats.slice(0, setup.players).some((s) => s.kind === 'human');
}

export function setupSummary(setup: MatchSetup): string {
  const r = roundsFor(setup.players);
  return `${setup.mode === 'bet' ? 'Scommessa · ' : ''}${r} round + finale · circa ${Math.round(setup.players * r * 0.3 + 3)} minuti`;
}

export interface Match {
  conn: GameConnection;
  /** Posti umani, nell'ordine di seduta. */
  humans: number[];
}

let current: Match | null = null;

export function startMatch(setup: MatchSetup, options: { botDelayMs?: number; seed?: number } = {}): Match {
  current?.conn.close();
  const seed = options.seed ?? takeTestSeed() ?? (Math.random() * 2 ** 32) >>> 0;
  const conn = new LocalConnection({ seats: seatConfigs(setup), seed, rules: setup.mode === 'bet' ? { mode: 'bet' } : undefined }, { botDelayMs: options.botDelayMs ?? takeTestDelay() ?? 1000 * PACES[setup.pace].mult });
  current = { conn, humans: [...conn.seats] };
  return current;
}

export function currentMatch(): Match | null {
  return current;
}

export function endMatch(): void {
  current?.conn.close();
  current = null;
}

/** Per i test end-to-end: pausa dei bot ridotta. */
function takeTestDelay(): number | null {
  try {
    const raw = window.localStorage.getItem('totem.secretBotDelay');
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}

/** Per i test end-to-end: un seme fisso passato dal browser (non è un segreto: serve solo a rendere ripetibile la prova). */
function takeTestSeed(): number | null {
  try {
    const raw = window.localStorage.getItem('totem.secretSeed');
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}
