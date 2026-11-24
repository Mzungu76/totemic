/**
 * Partita locale: la stanza gira nel browser, con bot. Usa la stessa Room dell'online, quindi le regole e il
 * controllo delle azioni sono identici. Con più posti umani (un solo telefono) ogni posto ha la sua vista.
 */
import type { SAction } from '../domain/secret/model';
import { Room, type RoomConfig } from '../online/room';
import type { RoomView } from '../online/protocol';
import type { ActOutcome, GameConnection } from './connection';

export interface LocalOptions {
  /** Unità di tempo dei bot (ms): pensano ~1,5–2,3 unità, annunciano per 1, poi compiono. Nei test si riduce. */
  botDelayMs?: number;
}

export class LocalConnection implements GameConnection {
  readonly seats: readonly number[];
  private room: Room;
  private cache = new Map<number, RoomView>();
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private delay: number;
  private closed = false;

  constructor(config: RoomConfig, options: LocalOptions = {}) {
    this.room = new Room(config);
    this.seats = config.seats.map((s, p) => (s.kind === 'human' ? p : -1)).filter((p) => p >= 0);
    this.delay = options.botDelayMs ?? 1000;
    this.refresh();
    this.scheduleBots();
  }

  views(): Map<number, RoomView> {
    return this.cache;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  status(): 'open' {
    return 'open';
  }

  async act(seat: number, action: SAction): Promise<ActOutcome> {
    if (this.closed) return { ok: false, error: 'closed' };
    const r = this.room.act(seat, action);
    if (!r.ok) return { ok: false, error: r.error };
    this.refresh();
    this.scheduleBots();
    return { ok: true };
  }

  close(): void {
    this.closed = true;
    if (this.timer) clearTimeout(this.timer);
    this.listeners.clear();
  }

  private refresh(): void {
    this.cache = new Map(this.seats.map((p) => [p, this.room.view(p)]));
    this.listeners.forEach((l) => l());
  }

  /**
   * I bot si comportano come persone: pensano, ANNUNCIANO la mossa (si vede il blocco scelto e gli scatti che salgono),
   * la compiono, e poi lasciano il tempo di vedere cosa è successo prima che tocchi al prossimo.
   */
  private scheduleBots(): void {
    if (this.closed || this.timer || this.room.nextBot() === null) return;
    const base = this.delay;
    // Ritmo lento, un'azione alla volta (~7 s a ritmo normale): ~4,6 s per vedere l'esito di quella prima e la riflessione, ~2,8 s di mossa annunciata.
    const wait = this.room.hasPending ? base * 2.8 : base * (4.2 + Math.random() * 0.8);
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.closed) return;
      if (this.room.hasPending) this.room.commitBot();
      else this.room.planBot();
      this.refresh();
      this.scheduleBots();
    }, wait);
  }
}
