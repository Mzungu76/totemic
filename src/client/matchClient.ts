/**
 * Collegamento del browser a una stanza online (WebSocket verso il Durable Object).
 * Si ricollega da solo con attesa crescente, ricorda il proprio gettone (così un ricaricamento riporta al proprio posto)
 * e a ogni collegamento riceve lo stato corrente. Non conosce React: l'interfaccia si iscrive con `subscribe`.
 */
import { PROTOCOL_VERSION, type Auth, type ClientMsg, type MatchView, type Profile, type ServerMsg } from '../online/protocol';

export type Status = 'connecting' | 'open' | 'failed';

export interface ClientState {
  status: Status;
  seat: number;
  view: MatchView | null;
  /** Orologio locale meno orologio del server all'arrivo dell'ultimo stato (per far scorrere l'orologio della partita qui). */
  skew: number;
  /** Messaggio da mostrare se il collegamento è fallito per sempre. */
  error: string | null;
}

export interface SocketLike {
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((ev: { data: string }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
}

export interface ClientOptions {
  room: string;
  profile: Profile;
  /** Credenziali del giocatore: la stanza le passa al server per la bravura. */
  auth?: Auth | null;
  /** Dove si ricorda il gettone; senza, non si ricorda. */
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
  createSocket?: (url: string) => SocketLike;
  schedule?: (fn: () => void, ms: number) => unknown;
  baseUrl?: string;
}

const tokenKey = (room: string) => `makoka.token.${room}`;

export class MatchClient {
  private st: ClientState = { status: 'connecting', seat: -1, view: null, skew: 0, error: null };
  private listeners = new Set<() => void>();
  private sayListeners = new Set<(seat: number, i: number) => void>();
  private socket: SocketLike | null = null;
  private retries = 0;
  private everOpened = false;
  private closed = false;
  private ping: ReturnType<typeof setInterval> | null = null;
  private opts: ClientOptions;

  constructor(opts: ClientOptions) {
    this.opts = opts;
    this.connect();
  }

  getState = (): ClientState => this.st;

  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  private set(patch: Partial<ClientState>): void {
    this.st = { ...this.st, ...patch };
    this.listeners.forEach((l) => l());
  }

  private url(): string {
    const base = this.opts.baseUrl ?? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`;
    return `${base}/api/rooms/${this.opts.room}/ws`;
  }

  private connect(): void {
    if (this.closed) return;
    const make = this.opts.createSocket ?? ((u: string) => new WebSocket(u) as unknown as SocketLike);
    const sock = make(this.url());
    this.socket = sock;
    sock.onopen = () => {
      this.everOpened = true;
      this.sendRaw({ t: 'hello', v: PROTOCOL_VERSION, token: this.readToken(), profile: this.opts.profile, ...(this.opts.auth ? { auth: this.opts.auth } : {}) });
      if (this.ping) clearInterval(this.ping);
      this.ping = setInterval(() => this.sendRaw({ t: 'ping' }), 25_000);
    };
    sock.onmessage = (ev) => {
      let msg: ServerMsg;
      try {
        msg = JSON.parse(ev.data) as ServerMsg;
      } catch {
        return;
      }
      this.onMessage(msg);
    };
    const lost = () => {
      if (this.socket !== sock) return;
      if (this.ping) clearInterval(this.ping);
      if (this.closed || this.st.status === 'failed') return;
      this.retries++;
      if (!this.everOpened && this.retries >= 3) return this.set({ status: 'failed', error: 'Non trovo questa stanza. Controlla il codice.' });
      this.set({ status: 'connecting' });
      const wait = Math.min(8000, 700 * 2 ** Math.min(this.retries, 4));
      (this.opts.schedule ?? setTimeout)(() => this.connect(), wait);
    };
    sock.onclose = lost;
    sock.onerror = () => undefined; // dopo l'errore arriva comunque `close`
  }

  /** Codice della stanza. */
  get room(): string {
    return this.opts.room;
  }

  private readToken(): string | null {
    try {
      return this.opts.storage?.getItem(tokenKey(this.opts.room)) ?? null;
    } catch {
      return null;
    }
  }

  private onMessage(msg: ServerMsg): void {
    if (msg.t === 'welcome') {
      this.retries = 0;
      try {
        this.opts.storage?.setItem(tokenKey(this.opts.room), msg.token);
      } catch {
        /* senza archiviazione non si recupera il posto dopo un ricaricamento */
      }
      this.set({ status: 'open', seat: msg.seat, view: msg.view, skew: skewOf(msg.view), error: null });
    } else if (msg.t === 'state') {
      this.set({ view: msg.view, skew: skewOf(msg.view) });
    } else if (msg.t === 'said') {
      this.sayListeners.forEach((l) => l(msg.seat, msg.i));
    } else if (msg.t === 'error') {
      if (msg.code === 'full' || msg.code === 'closed' || msg.code === 'bad-version') {
        this.closed = true;
        this.socket?.close();
        this.set({ status: 'failed', error: msg.message });
      }
    }
  }

  private sendRaw(m: ClientMsg): void {
    try {
      this.socket?.send(JSON.stringify(m));
    } catch {
      /* il collegamento si sta chiudendo: lo gestisce `close` */
    }
  }

  move(pos: number, steps: number, to?: number): void {
    const seq = this.st.view?.game?.moves.length ?? 0;
    this.sendRaw({ t: 'move', seq, pos, steps, ...(to !== undefined ? { to } : {}) });
  }

  ready(): void {
    this.sendRaw({ t: 'ready' });
  }

  /** «Abbandona»: la partita è persa (annullata se non si sono ancora fatte le prime mosse). */
  resign(): void {
    this.sendRaw({ t: 'resign' });
  }

  /** Manda un messaggio rapido (indice in QUICK_MESSAGES). */
  say(i: number): void {
    this.sendRaw({ t: 'say', i });
  }

  /** Ascolta i messaggi rapidi (anche i propri, che tornano dal server). */
  onSaid = (l: (seat: number, i: number) => void): (() => void) => {
    this.sayListeners.add(l);
    return () => this.sayListeners.delete(l);
  };

  close(): void {
    this.closed = true;
    if (this.ping) clearInterval(this.ping);
    this.socket?.close();
  }
}

const skewOf = (v: MatchView): number => (v.clock ? Date.now() - v.clock.now : 0);

/** Dimentica il gettone di una stanza (quando si lascia la partita di proposito). */
export function forgetRoom(room: string, storage?: Pick<Storage, 'removeItem'>): void {
  try {
    storage?.removeItem(tokenKey(room));
  } catch {
    /* niente da fare */
  }
}
