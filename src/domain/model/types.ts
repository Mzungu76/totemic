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
   * Limite di sicurezza sul numero di mosse totali. Con il regolamento attuale
   * non viene mai raggiunto: ogni mossa consuma almeno uno scatto verso un
   * allineamento e gli scatti mancanti sono al massimo 6 × 5 = 30.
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
  /** true se con questo scatto il blocco più basso che ruota si è collegato al Fuoco Sacro. */
  anchored: boolean;
}

/** Mossa completa e risolta, come registrata nella cronologia. */
export interface Move {
  selectedBlockId: string;
  /** Blocchi che ruotano: il gruppo selezionato e tutti i blocchi sopra. */
  selectedGroupBlockIds: string[];
  /** Scatti richiesti dal giocatore. */
  steps: number;
  /** Scatti eseguiti (uguali a steps: le mosse oltre l'allineamento sono rifiutate). */
  effectiveSteps: number;
  /** Collegamenti bloccati dopo la mossa (indici). */
  resultingLocks: number[];
  /** Collegamenti creati dalla mossa (indici). */
  newLocks: number[];
  /** 1 se la mossa ha unito il gruppo a un gruppo sottostante non ancorato, altrimenti 0. */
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
  readonly version: 3;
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
  /**
   * Il secondo giocatore (posto 2) sceglie chi inizia. Finché non l'ha fatto
   * (startChosen = false) nessuna mossa è ammessa.
   */
  readonly startChosen: boolean;
  /** Indice del giocatore che sceglie chi inizia. */
  readonly chooserIndex: number;
  readonly moveHistory: readonly MoveRecord[];
  readonly status: GameStatus;
  readonly winnerId: string | null;
  readonly rulesConfig: RulesConfig;
  /** Conteggio delle occorrenze di ogni hash di stato (le posizioni non si ripetono mai: controllo di coerenza). */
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
  | 'beyond-alignment'
  | 'start-not-chosen';
