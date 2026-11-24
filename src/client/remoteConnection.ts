/**
 * Partita online: WebSocket verso la stanza (Durable Object). Un posto per dispositivo.
 * Si ricollega da solo (con attesa crescente) e a ogni ricollegamento riceve di nuovo lo stato corrente.
 */
import type { SAction } from '../domain/secret/model';
import { PROTOCOL_VERSION, type ClientMsg, type RoomView, type ServerMsg } from '../online/protocol';
import type { ActOutcome, GameConnection } from './connection';

/** Parte di WebSocket che serve: permette di sostituirlo nei test. */
export interface SocketLike {
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((ev: { data: string }) => void) | null;
  onclose: (() => void) | null;
}

export interface RemoteOptions {
  /** URL del WebSocket, es. wss://host/api/rooms/ABCDE/ws */
  url: string;
  room: string;
  token: string;
  createSocket?: (url: string) => SocketLike;
  /** Pianificazione del ricollegamento (sostituibile nei test). */
  schedule?: (fn: () => void, ms: number) => void;
}

export class RemoteConnection implements GameConnection {
  private seat = -1;
  private view: RoomView | null = null;
  private listeners = new Set<() => void>();
  private socket: SocketLike | null = null;
  private state: 'connecting' | 'open' | 'closed' = 'connecting';
  private pending: ((o: ActOutcome) => void) | null = null;
  private retries = 0;
  private closedByUser = false;
  private opts: RemoteOptions;

  constructor(opts: RemoteOptions) {
    this.opts = opts;
    this.connect();
  }

  get seats(): readonly number[] {
    return this.seat >= 0 ? [this.seat] : [];
  }

  views(): Map<number, RoomView> {
    return this.view ? new Map([[this.seat, this.view]]) : new Map();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  status(): 'connecting' | 'open' | 'closed' {
    return this.state;
  }

  act(seat: number, action: SAction): Promise<ActOutcome> {
    if (!this.socket || this.state !== 'open' || seat !== this.seat || !this.view) return Promise.resolve({ ok: false, error: 'not-connected' });
    return new Promise((resolve) => {
      this.pending = resolve;
      this.send({ t: 'act', seq: this.view!.seq, action });
    });
  }

  close(): void {
    this.closedByUser = true;
    this.socket?.close();
    this.state = 'closed';
    this.listeners.clear();
  }

  private send(msg: ClientMsg): void {
    this.socket?.send(JSON.stringify(msg));
  }

  private connect(): void {
    const make = this.opts.createSocket ?? ((u: string) => new WebSocket(u) as unknown as SocketLike);
    this.state = 'connecting';
    const s = make(this.opts.url);
    this.socket = s;
    s.onopen = () => {
      this.send({ t: 'hello', v: PROTOCOL_VERSION, room: this.opts.room, token: this.opts.token });
    };
    s.onmessage = (ev) => this.handle(JSON.parse(ev.data) as ServerMsg);
    s.onclose = () => {
      this.socket = null;
      if (this.closedByUser) return;
      this.state = 'connecting';
      this.pending?.({ ok: false, error: 'disconnected' });
      this.pending = null;
      this.notify();
      const wait = Math.min(8000, 500 * 2 ** this.retries++);
      (this.opts.schedule ?? ((fn, ms) => void setTimeout(fn, ms)))(() => !this.closedByUser && this.connect(), wait);
    };
  }

  private handle(m: ServerMsg): void {
    if (m.t === 'welcome') {
      this.seat = m.seat;
      this.view = m.view;
      this.state = 'open';
      this.retries = 0;
      this.notify();
    } else if (m.t === 'state') {
      this.view = m.view;
      this.pending?.({ ok: true });
      this.pending = null;
      this.notify();
    } else if (m.t === 'error') {
      this.pending?.({ ok: false, error: m.code });
      this.pending = null;
      if (m.code === 'bad-token' || m.code === 'bad-version') {
        this.closedByUser = true;
        this.state = 'closed';
        this.notify();
      }
    }
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }
}
