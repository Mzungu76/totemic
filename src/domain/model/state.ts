import { buildLocks } from '../rules/alignment';
import { deriveGroupsFrom } from '../rules/groups';
import { locksFromOrientations } from '../rules/kernel';
import { DEFAULT_RULES } from '../rules/rulesConfig';
import { makeBlockDefinition } from './blocks';
import { ANIMAL_IDS, MAX_PLAYERS, MIN_PLAYERS, NUM_BLOCKS } from './constants';
import { mod6 } from './orientation';
import { createRng, shuffle } from './rng';
import type { BlockDefinition, GameState, LockState, Player, RulesConfig } from './types';

/**
 * Costruisce uno stato coerente: i gruppi sono sempre ricalcolati dai collegamenti.
 */
export function buildState(params: {
  seed: number;
  blockDefs: readonly BlockDefinition[];
  /** blockId dal basso verso l'alto. */
  stackOrder: readonly string[];
  orientations: readonly number[];
  locks: readonly boolean[];
  players: readonly Player[];
  currentPlayerIndex: number;
  firstPlayerIndex: number;
  startChosen?: boolean;
  chooserIndex?: number;
  rulesConfig: RulesConfig;
  moveHistory?: GameState['moveHistory'];
  status?: GameState['status'];
  winnerId?: string | null;
  repeatedStateKeys?: GameState['repeatedStateKeys'];
}): GameState {
  const blocks = params.stackOrder.map((blockId, stackIndex) => ({
    blockId,
    orientation: mod6(params.orientations[stackIndex]),
    stackIndex,
  }));
  const locks: LockState[] = buildLocks(params.stackOrder, params.locks);
  const groups = deriveGroupsFrom(params.stackOrder, locks);
  const base: GameState = {
    version: 3,
    seed: params.seed,
    blockDefs: params.blockDefs,
    blocks,
    locks,
    groups,
    players: params.players,
    currentPlayerIndex: params.currentPlayerIndex,
    firstPlayerIndex: params.firstPlayerIndex,
    startChosen: params.startChosen ?? true,
    chooserIndex: params.chooserIndex ?? 1 % params.players.length,
    moveHistory: params.moveHistory ?? [],
    status: params.status ?? 'playing',
    winnerId: params.winnerId ?? null,
    rulesConfig: params.rulesConfig,
    repeatedStateKeys: params.repeatedStateKeys ?? {},
  };
  return deepFreeze(base);
}

/**
 * Preparazione (regolamento 3.7):
 * 1. mescola i sei blocchi; 2. orientamento casuale 0..5 per ciascuno;
 * 3. la base resta a 0; 4. gli allineamenti presenti vengono bloccati;
 * 5. se il totem è già completo si rigenera; 6. chi inizia:
 *    - `chooseStart: true` (regola dell'app): il secondo giocatore (posto 2) vede il
 *      Totem e sceglie chi inizia con chooseFirstPlayer; finché non sceglie, nessuna mossa;
 *    - altrimenti (default, utile per test e simulazioni) il primo giocatore è sorteggiato.
 */
export function createInitialGame(
  seed: number,
  players: readonly Player[],
  rulesConfig: RulesConfig = DEFAULT_RULES,
  options: { chooseStart?: boolean } = {},
): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`Numero di giocatori non valido: ${players.length} (ammessi ${MIN_PLAYERS}-${MAX_PLAYERS})`);
  }
  const ids = new Set(players.map((p) => p.id));
  if (ids.size !== players.length) throw new Error('Gli id dei giocatori devono essere unici');

  const rng = createRng(seed);
  const order = shuffle(ANIMAL_IDS, rng);
  let orientations: number[];
  let locks: boolean[];
  do {
    orientations = Array.from({ length: NUM_BLOCKS }, () => rng.int(6));
    locks = locksFromOrientations(orientations);
  } while (locks.every(Boolean));
  const firstPlayerIndex = rng.int(players.length);

  const choose = options.chooseStart === true;
  const params = {
    seed,
    blockDefs: order.map(makeBlockDefinition),
    stackOrder: order,
    orientations,
    locks,
    players,
    // In attesa della scelta il giocatore di turno è provvisoriamente il primo posto.
    currentPlayerIndex: choose ? 0 : firstPlayerIndex,
    firstPlayerIndex: choose ? 0 : firstPlayerIndex,
    startChosen: !choose,
    chooserIndex: 1,
    rulesConfig,
  };
  return buildState({ ...params, repeatedStateKeys: { [getStateHash(buildState(params))]: 1 } });
}

/** Hash stabile: orientamenti, collegamenti e giocatore di turno. */
export function getStateHash(state: GameState): string {
  const o = state.blocks.map((b) => b.orientation).join('');
  const l = state.locks.map((x) => (x.locked ? '1' : '0')).join('');
  return `${o}:${l}:${state.currentPlayerIndex}`;
}

const SERIAL_KIND = 'totem-game';

export function serializeGame(state: GameState): string {
  return JSON.stringify({ kind: SERIAL_KIND, data: state });
}

export function deserializeGame(raw: string): GameState {
  const parsed = JSON.parse(raw) as { kind?: string; data?: GameState };
  if (parsed?.kind !== SERIAL_KIND || !parsed.data) throw new Error('Dati di partita non riconosciuti');
  const s = parsed.data;
  if (s.version !== 3) throw new Error(`Versione di salvataggio non supportata: ${String(s.version)}`);
  if (!Array.isArray(s.blocks) || s.blocks.length !== NUM_BLOCKS) throw new Error('Blocchi non validi');
  if (!Array.isArray(s.locks) || s.locks.length !== NUM_BLOCKS) throw new Error('Collegamenti non validi');
  if (!Array.isArray(s.players) || s.players.length < MIN_PLAYERS) throw new Error('Giocatori non validi');
  if (typeof s.startChosen !== 'boolean' || !Number.isInteger(s.chooserIndex)) throw new Error('Scelta di chi inizia non valida');
  // Ricostruisce lo stato per ricalcolare i gruppi e verificare la coerenza.
  const rebuilt = buildState({
    seed: s.seed,
    blockDefs: s.blockDefs,
    stackOrder: s.blocks.map((b) => b.blockId),
    orientations: s.blocks.map((b) => b.orientation),
    locks: s.locks.map((l) => l.locked),
    players: s.players,
    currentPlayerIndex: s.currentPlayerIndex,
    firstPlayerIndex: s.firstPlayerIndex,
    startChosen: s.startChosen,
    chooserIndex: s.chooserIndex,
    rulesConfig: s.rulesConfig,
    moveHistory: s.moveHistory,
    status: s.status,
    winnerId: s.winnerId,
    repeatedStateKeys: s.repeatedStateKeys,
  });
  const expected = locksFromOrientations(rebuilt.blocks.map((b) => b.orientation));
  rebuilt.locks.forEach((l, i) => {
    if (l.locked && !expected[i]) throw new Error('Salvataggio incoerente: collegamento bloccato ma non allineato');
  });
  return rebuilt;
}

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const v of Object.values(obj as Record<string, unknown>)) deepFreeze(v);
  }
  return obj;
}

/**
 * Crea una partita da orientamenti espliciti (test, tutorial, esempi del regolamento).
 * I collegamenti iniziali sono riconosciuti automaticamente come al setup.
 */
export function createGameFromOrientations(params: {
  orientations: readonly number[];
  players: readonly Player[];
  rulesConfig?: RulesConfig;
  stackOrder?: readonly (typeof ANIMAL_IDS)[number][];
  currentPlayerIndex?: number;
  seed?: number;
}): GameState {
  if (params.orientations.length !== NUM_BLOCKS) throw new Error('Servono sei orientamenti');
  const order = params.stackOrder ?? ANIMAL_IDS;
  const current = params.currentPlayerIndex ?? 0;
  const p = {
    seed: params.seed ?? 0,
    blockDefs: order.map(makeBlockDefinition),
    stackOrder: order,
    orientations: params.orientations,
    locks: locksFromOrientations(params.orientations.map(mod6)),
    players: params.players,
    currentPlayerIndex: current,
    firstPlayerIndex: current,
    rulesConfig: params.rulesConfig ?? DEFAULT_RULES,
  };
  return buildState({ ...p, repeatedStateKeys: { [getStateHash(buildState(p))]: 1 } });
}
