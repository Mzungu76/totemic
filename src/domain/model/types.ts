import type { ANIMAL_IDS } from './constants';

export type AnimalId = (typeof ANIMAL_IDS)[number];

/** Orientamento intero 0..5: ogni unità = 60° in senso orario rispetto al Fuoco Sacro. */
export type Orientation = number;

export interface BlockPalette {
  /** Colore principale delle facce laterali. */
  body: string;
  /** Colore di accento per i motivi geometrici. */
  accent: string;
  /** Colore secondario per bande e intagli. */
  trim: string;
}

/** Identità fissa di un blocco: non cambia durante la partita. */
export interface BlockDefinition {
  id: string;
  animal: AnimalId;
  colorPalette: BlockPalette;
  faceArtKey: AnimalId;
}

/** Stato dinamico di un blocco. stackIndex 0 = blocco più basso, appoggiato sulla base. */
export interface BlockState {
  blockId: string;
  orientation: Orientation;
  stackIndex: number;
}

/**
 * Collegamento tra due elementi adiacenti.
 * linkIndex 0 = Fuoco Sacro ↔ blocco in posizione 0.
 * linkIndex i (1..5) = blocco i-1 ↔ blocco i.
 */
export interface LockState {
  linkIndex: number;
  lowerBlockId: string | 'base';
  upperBlockId: string;
  locked: boolean;
}

/** Gruppo rigido: blocchi consecutivi uniti da collegamenti permanenti. */
export interface RigidGroup {
  /** Identificatore stabile del gruppo: "g<indice più basso>-<indice più alto>". */
  id: string;
  /** blockId ordinati dal basso verso l'alto. */
  blockIds: string[];
  stackIndices: number[];
  /** true se il gruppo è collegato al Fuoco Sacro: non può più ruotare. */
  anchored: boolean;
}

export type PlayerType = 'human' | 'bot';
export type BotLevel = 1 | 2 | 3 | 4 | 5;

export interface Player {
  id: string;
  name: string;
  type: PlayerType;
  botLevel?: BotLevel;
  avatarKey: string;
  color: string;
}

export interface RulesConfig {
  /**
   * Regola di progressione MVP (assunzione di design dichiarata):
   * una mossa è valida solo se, durante la sequenza di scatti, crea almeno
   * un nuovo collegamento permanente. Garantisce la terminazione: al massimo
   * sei mosse per partita. Impostarla a false solo nel simulatore di design.
   */
  mustCreateLockPerMove: boolean;
  /** Limite tecnico di scatti per mossa (default 30). */
  maxStepsPerMove: number;
  /**
   * VARIANTE SPERIMENTALE (default false = regolamento base): se true la rotazione
   * termina al primo nuovo collegamento, senza proseguire con il gruppo fuso.
   * Vedi docs/game-balance-report.md.
   */
  stopOnFirstLock: boolean;
  /**
   * Limite di sicurezza sul numero di mosse totali. Con mustCreateLockPerMove=true
   * non viene mai raggiunto (≤ 6 mosse); serve per la variante sperimentale.
   * Al raggiungimento la partita termina in stato "draw".
   */
  maxMovesSafety: number;
}

export type GameStatus = 'playing' | 'won' | 'draw';

/** Richiesta di mossa proveniente da UI o bot. */
export interface MoveInput {
  selectedBlockId: string;
  steps: number;
}

/** Un singolo scatto di 60° elaborato dal motore. */
export interface StepTrace {
  /** Numero dello scatto, a partire da 1. */
  step: number;
  /** Posizioni dei blocchi che hanno ruotato in questo scatto. */
  movedStackIndices: number[];
  /** Orientamenti di tutti i blocchi dopo lo scatto. */
  orientationsAfter: Orientation[];
  /** Collegamenti diventati permanenti in questo scatto. */
  newLinks: number[];
  /** true se il gruppo mobile si è ancorato al Fuoco Sacro con questo scatto. */
  anchored: boolean;
}

/** Mossa completa e risolta, come registrata nella cronologia. */
export interface Move {
  selectedBlockId: string;
  /** Blocchi del gruppo selezionato all'inizio della mossa. */
  selectedGroupBlockIds: string[];
  /** Scatti richiesti dal giocatore. */
  steps: number;
  /** Scatti realmente eseguiti (meno di steps se il gruppo si è ancorato prima). */
  effectiveSteps: number;
  /** Collegamenti bloccati dopo la mossa (indici). */
  resultingLocks: number[];
  /** Collegamenti creati dalla mossa (indici). */
  newLocks: number[];
  /** Numero di fusioni tra gruppi non ancorati avvenute durante la mossa. */
  merges: number;
  /** Hash dello stato risultante. */
  stateHash: string;
  victory: boolean;
}

export interface MoveRecord {
  playerId: string;
  move: Move;
}

export interface GameState {
  readonly version: 1;
  readonly seed: number;
  readonly blockDefs: readonly BlockDefinition[];
  /** Ordinati per stackIndex (0 = in basso). */
  readonly blocks: readonly BlockState[];
  readonly locks: readonly LockState[];
  /** Derivati dai collegamenti: mai modificati a mano. */
  readonly groups: readonly RigidGroup[];
  readonly players: readonly Player[];
  readonly currentPlayerIndex: number;
  readonly firstPlayerIndex: number;
  readonly moveHistory: readonly MoveRecord[];
  readonly status: GameStatus;
  readonly winnerId: string | null;
  readonly rulesConfig: RulesConfig;
  /** Conteggio delle occorrenze di ogni hash di stato (rilevazione cicli nella variante). */
  readonly repeatedStateKeys: Readonly<Record<string, number>>;
}

export type MoveValidation =
  | { valid: true }
  | { valid: false; code: MoveErrorCode; message: string };

export type MoveErrorCode =
  | 'game-over'
  | 'unknown-block'
  | 'invalid-steps'
  | 'anchored-group'
  | 'no-new-lock'
  | 'no-op';
