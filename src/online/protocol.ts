/**
 * Protocollo tra client e stanza di gioco. Identico per la partita locale (bot nel browser) e per quella online
 * (Durable Object su Cloudflare): cambia solo il trasporto. Solo tipi e costanti: nessuna dipendenza da DOM o runtime.
 *
 * REGOLA D'ORO: la stanza è l'unica a conoscere le identità segrete. Un client riceve solo `RoomView`,
 * che contiene la vista del proprio posto (la propria testa, mai quella degli altri) e, a partita finita, le identità.
 */
import type { SAction, SView } from '../domain/secret/model';

export const PROTOCOL_VERSION = 1;

export interface SeatConfig {
  name: string;
  kind: 'human' | 'bot';
  /** Livello del bot (1–5) se `kind` è 'bot'. */
  level?: number;
}

export interface SeatInfo extends SeatConfig {
  alive: boolean;
}

/** Ciò che un posto può sapere in un dato momento. */
export interface RoomView {
  /** Numero di azioni applicate finora: serve a riconoscere un client rimasto indietro. */
  seq: number;
  /** Per quale posto è questa vista. */
  seat: number;
  seats: SeatInfo[];
  game: SView;
  over: boolean;
  winner: number;
  /** Solo a partita finita: la testa di ogni giocatore. */
  reveal: number[] | null;
  /**
   * Mossa che un bot ha deciso e sta per compiere. È annunciata un attimo prima, così chi guarda capisce cosa succede
   * (blocco evidenziato, scatti che salgono). È già una informazione pubblica: tra poco sarà nel registro.
   */
  intent: { seat: number; action: SAction } | null;
}

export type ClientMsg =
  | { t: 'hello'; v: number; room: string; token: string }
  | { t: 'act'; seq: number; action: SAction }
  | { t: 'ping' };

export type ServerMsg =
  | { t: 'welcome'; v: number; seat: number; view: RoomView }
  | { t: 'state'; view: RoomView }
  | { t: 'error'; code: ErrorCode; message: string }
  | { t: 'pong' };

export type ErrorCode = 'bad-version' | 'bad-token' | 'not-joined' | 'not-your-turn' | 'illegal' | 'stale' | 'game-over' | 'bad-message';

/** Messaggio di creazione di una stanza (HTTP, lato host). */
export interface CreateRoomRequest {
  seats: SeatConfig[];
  seed?: number;
}

export interface CreateRoomResponse {
  room: string;
  /** Un gettone per posto umano (null per i bot): chi lo possiede può sedersi a quel posto. */
  tokens: (string | null)[];
}
