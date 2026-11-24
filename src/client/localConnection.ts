/**
 * Partita locale: la stanza gira nel browser, con bot. Usa la stessa Room dell'online, quindi le regole e il
 * controllo delle azioni sono identici. Con più posti umani (un solo telefono) ogni posto ha la sua vista.
 */
import type { SAction } from '../domain/secret/model';
import { Room, type RoomConfig } from '../online/room';
import type { RoomView } from '../online/protocol';
import type { ActOutcome, GameConnection } from './connection';

export interface LocalOptions {
  /** Pausa tra una mossa dei bot e la successiva (ms). 0 = subito. */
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
    this.delay = options.botDelayMs ?? 900;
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

  private scheduleBots(): void {
    if (this.closed || this.timer || this.room.nextBot() === null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.closed) return;
      this.room.stepBot();
      this.refresh();
      this.scheduleBots();
    }, this.delay);
  }
}
