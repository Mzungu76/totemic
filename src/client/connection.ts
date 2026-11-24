/**
 * Collegamento tra l'interfaccia e una partita. L'interfaccia parla SOLO con questa interfaccia: non sa se
 * i bot girano nel browser (LocalConnection) o se la partita è su un Durable Object (RemoteConnection).
 * Qualunque sia il trasporto, riceve soltanto `RoomView`: mai le identità degli altri giocatori.
 */
import type { SAction } from '../domain/secret/model';
import type { RoomView } from '../online/protocol';

export type ActOutcome = { ok: true } | { ok: false; error: string };

export interface GameConnection {
  /** Posti controllati da questo dispositivo (uno online; più d'uno con un solo telefono). */
  readonly seats: readonly number[];
  /** Ultima vista nota di ogni posto controllato (vuota finché non è arrivata). */
  views(): Map<number, RoomView>;
  /** Si registra agli aggiornamenti; restituisce la funzione per annullare. */
  subscribe(listener: () => void): () => void;
  act(seat: number, action: SAction): Promise<ActOutcome>;
  /** Stato del collegamento (solo online). */
  status(): 'connecting' | 'open' | 'closed';
  close(): void;
}
