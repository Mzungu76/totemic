/**
 * Protocollo di Makoka online. Il gioco ha informazioni pubbliche (niente segreti): la stanza tiene solo il seme del totem,
 * chi inizia e l'elenco delle mosse; ogni client rigioca le mosse con il motore e ottiene lo stesso stato. Solo tipi e costanti.
 */
export const PROTOCOL_VERSION = 5; // 5: Sonno, Rabbia e Inseguimento (mosse con steps −1 = rabbia, −4 = inseguimento con `to`); 4: il Sonno (steps 0 = addormenta)

export type Fmt = 'bo3' | 'single';

export interface MatchConfig {
  /** Altezza del totem (3–6). */
  height: number;
  fmt: Fmt;
  /** Regola della torta: uno prepara il totem, l'altro sceglie chi inizia. */
  pie: boolean;
}

export interface Profile {
  nick: string;
  face: number;
  /** Bravura dichiarata dal giocatore (da convalidare con il server quando ci saranno gli account). */
  rating?: number;
}

export type Phase = 'waiting' | 'preparing' | 'choosing' | 'playing' | 'between' | 'over' | 'closed';

export interface MoveRec {
  pos: number;
  /** ≥ 1 = rotazione; 0 = addormenta il blocco `pos` (variante Sonno, ora parte del gioco base). */
  steps: number;
  /** Inseguimento (steps −4): posizione del secondo gruppo, −1 = seconda azione sprecata. */
  to?: number;
  /** Inseguimento: gli scatti dell'inseguitore e dell'inseguito. */
  r?: [number, number];
}

export interface MatchView {
  room: string;
  config: MatchConfig;
  /** Due posti: null finché nessuno si siede. */
  seats: ({ profile: Profile; connected: boolean } | null)[];
  phase: Phase;
  series: { wins: [number, number]; game: number; done: boolean };
  /** Chi ha vinto la serie (−1 se non ancora). */
  seriesWinner: -1 | 0 | 1;
  /** Vero se la serie è finita perché uno ha abbandonato (assente troppo a lungo). */
  forfeit: boolean;
  /** Partita in corso o appena finita. `id` cambia a ogni nuova partita. */
  game: { id: number; o: number[]; starter: 0 | 1; blocks: number; moves: MoveRec[]; /** Partita con il Sonno (le mosse con steps 0 addormentano un animale). */ sleep: boolean; /** Partita con Sonno, Rabbia e Inseguimento (le partite iniziate prima erano solo con il Sonno). */ full: boolean } | null;
  /** Regola della torta: il totem in preparazione (preparing) o da scegliere (choosing), con chi lo prepara. */
  pending: { o: number[]; preparer: 0 | 1 } | null;
  /** Chi ha già premuto «pronto» per la prossima partita o la rivincita. */
  ready: [boolean, boolean];
}

export type ClientMsg =
  | { t: 'hello'; v: number; token: string | null; profile: Profile }
  | { t: 'move'; seq: number; pos: number; steps: number; to?: number; r?: [number, number] }
  | { t: 'setup'; o: number[] }
  | { t: 'choose'; first: boolean }
  | { t: 'ready' }
  | { t: 'ping' };

export type ErrorCode = 'bad-version' | 'full' | 'closed' | 'not-joined' | 'not-your-turn' | 'illegal' | 'stale' | 'bad-message';

export type ServerMsg =
  | { t: 'welcome'; v: number; seat: number; token: string; view: MatchView }
  | { t: 'state'; view: MatchView }
  | { t: 'error'; code: ErrorCode; message: string }
  | { t: 'pong' };

/** Messaggi della coda per «Trova avversario». */
export type QueueClientMsg = { t: 'join'; v: number; config: MatchConfig; profile: Profile } | { t: 'cancel' } | { t: 'ping' };
export type QueueServerMsg = { t: 'waiting' } | { t: 'matched'; room: string } | { t: 'error'; message: string } | { t: 'pong' };

export interface CreateRoomRequest {
  config: MatchConfig;
}
export interface CreateRoomResponse {
  room: string;
}

/** Tempo dopo il quale chi resta solo, con l'avversario assente, vince a tavolino. */
export const FORFEIT_MS = 90_000;
/** Una stanza in cui nessuno entra si chiude dopo questo tempo. */
export const WAITING_MS = 30 * 60_000;
/** Una stanza abbandonata da entrambi si chiude dopo questo tempo. */
export const ABANDON_MS = 15 * 60_000;

export const ROOM_CODE_RE = /^[A-Z2-9]{5}$/;
export const NICK_MAX = 14;
