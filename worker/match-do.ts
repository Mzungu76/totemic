/**
 * Una partita online di Makoka: un Durable Object per stanza.
 *  - Tiene lo stato in `MatchCore` (src/online/match.ts, testato a parte) e lo salva dopo ogni cambiamento.
 *  - Parla WebSocket con il protocollo di src/online/protocol.ts, con la «hibernation API»: la stanza può dormire.
 *  - Un allarme controlla gli abbandoni (chi manca troppo a lungo perde a tavolino) e l'orologio (chi finisce il tempo perde).
 * Tutte le mosse sono controllate qui con il motore: un client non può barare.
 */
import { DurableObject } from 'cloudflare:workers';
import { MatchCore, type MatchData } from '../src/online/match';
import { PROTOCOL_VERSION, QUICK_MESSAGES, isRanked, ROOM_CODE_RE, SAY_GAP_MS, type Auth, type ClientMsg, type MatchConfig, type ServerMsg } from '../src/online/protocol';
import type { MatchResult } from './players-do';
import { randomToken, randomUnit } from './util';

export interface Attachment {
  seat?: number;
  /** Chi ha aperto il collegamento, se il Worker lo sa (playtest: id del tester). La stanza pubblica non lo usa. */
  who?: string;
  /** Ultimo messaggio rapido (ms): niente raffiche. */
  said?: number;
}

export class MatchDO extends DurableObject<Env> {
  protected core: MatchCore | null = null;

  protected async load(): Promise<MatchCore | null> {
    if (this.core) return this.core;
    const data = await this.ctx.storage.get<MatchData>('match');
    if (!data) return null;
    this.core = MatchCore.restore(data);
    return this.core;
  }

  private async save(): Promise<void> {
    if (!this.core) return;
    await this.ctx.storage.put('match', this.core.snapshot());
    const next = this.core.nextCheck(Date.now());
    if (next !== null) await this.ctx.storage.setAlarm(next);
  }

  /** Dice al lobby quanti giocatori sono collegati a questo tavolo (per il conteggio «chi c'è»). */
  protected async report(): Promise<void> {
    if (!this.core) return;
    const v = this.core.view();
    const n = v.phase === 'closed' ? 0 : v.seats.filter((s) => s?.connected).length;
    try {
      await this.env.LOBBY.get(this.env.LOBBY.idFromName('main')).fetch(new Request('https://lobby/room', { method: 'POST', body: JSON.stringify({ room: v.room, n }) }));
    } catch {
      /* il conteggio è solo indicativo */
    }
  }

  /**
   * Fine di una partita: il risultato va al server dei giocatori (una volta sola per partita). Con la Tre Lune a 6 teste aggiorna la bravura (non se
   * la partita è annullata); in ogni modalità conta chi ha abbandonato. Le credenziali dei posti restano nella stanza (mai nello stato
   * che vedono i client).
   */
  protected async rate(): Promise<void> {
    const v = this.core?.view();
    if (!v || !v.series.done || !v.end) return;
    const ranked = isRanked(v.config) && v.seriesWinner >= 0;
    const quitter = v.end.reason === 'resign' || v.end.reason === 'forfeit' || (v.end.reason === 'timeout' && v.end.void) ? v.end.quitter : undefined;
    if (!ranked && quitter === undefined) return;
    const key = `${v.room}-${v.series.game}`;
    if ((await this.ctx.storage.get<string>('rated')) === key) return;
    await this.ctx.storage.put('rated', key);
    const auth = (await this.ctx.storage.get<(Auth | null)[]>('auth')) ?? [null, null];
    const result: MatchResult = {
      key,
      winner: ranked ? (v.seriesWinner as 0 | 1) : -1,
      seats: [0, 1].map((i) => ({ auth: auth[i] ?? null, rating: v.seats[i]?.profile.rating })),
      ...(quitter !== undefined ? { quitter } : {}),
    };
    try {
      await this.env.PLAYERS.get(this.env.PLAYERS.idFromName('main')).fetch(new Request('https://players/result', { method: 'POST', body: JSON.stringify(result) }));
    } catch {
      /* la bravura resta com'era */
    }
  }

  private send(msg: ServerMsg): void {
    const raw = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if ((ws.deserializeAttachment() as Attachment | null)?.seat !== undefined) ws.send(raw);
    }
  }

  private broadcast(): void {
    if (!this.core) return;
    const msg: ServerMsg = { t: 'state', view: this.core.view() };
    for (const ws of this.ctx.getWebSockets()) {
      if ((ws.deserializeAttachment() as Attachment | null)?.seat !== undefined) ws.send(JSON.stringify(msg));
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/create') && request.method === 'POST') {
      if (await this.ctx.storage.get('match')) return new Response('Stanza già creata', { status: 409 });
      const body = (await request.json()) as { room: string; config: MatchConfig };
      if (!ROOM_CODE_RE.test(body.room)) return new Response('Codice non valido', { status: 400 });
      this.core = new MatchCore(body.room, body.config, Date.now());
      await this.created(body);
      await this.save();
      return Response.json({ room: body.room });
    }
    if (url.pathname.endsWith('/ws') && request.headers.get('Upgrade') === 'websocket') {
      const core = await this.load();
      if (!core || core.data.phase === 'closed') return new Response('Stanza inesistente', { status: 404 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment(this.attachFor(request));
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Not found', { status: 404 });
  }

  /** Punti di aggancio per il playtest (playtest/worker/rooms.ts); nella stanza pubblica non fanno nulla. */
  protected async created(_body: Record<string, unknown>): Promise<void> {}
  protected attachFor(_request: Request): Attachment {
    return {};
  }
  protected async seated(_seat: number, _who: string | undefined): Promise<void> {}

  private reply(ws: WebSocket, msg: ServerMsg): void {
    ws.send(JSON.stringify(msg));
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const core = await this.load();
    if (!core) return ws.close(1011, 'stanza inesistente');
    const raw = typeof data === 'string' ? data : new TextDecoder().decode(data);
    if (raw.length > 2000) return this.reply(ws, { t: 'error', code: 'bad-message', message: 'Messaggio troppo lungo.' });
    let msg: ClientMsg;
    try {
      msg = JSON.parse(raw) as ClientMsg;
    } catch {
      return this.reply(ws, { t: 'error', code: 'bad-message', message: 'Messaggio non valido.' });
    }
    const att = (ws.deserializeAttachment() as Attachment | null) ?? {};
    if (msg.t === 'ping') return this.reply(ws, { t: 'pong' });

    if (msg.t === 'hello') {
      if (msg.v !== PROTOCOL_VERSION) return this.reply(ws, { t: 'error', code: 'bad-version', message: 'Versione del gioco diversa: aggiorna la pagina.' });
      const r = core.join(typeof msg.token === 'string' ? msg.token : null, msg.profile ?? {}, Date.now(), randomToken, randomUnit);
      if (!r.ok) return this.reply(ws, { t: 'error', code: r.code, message: r.message });
      // un solo collegamento per posto: i vecchi vengono chiusi
      for (const other of this.ctx.getWebSockets()) {
        if (other !== ws && (other.deserializeAttachment() as Attachment | null)?.seat === r.seat) {
          other.serializeAttachment({});
          other.close(1000, 'sostituito');
        }
      }
      ws.serializeAttachment({ ...(att.who ? { who: att.who } : {}), seat: r.seat } satisfies Attachment);
      await this.seated(r.seat, att.who);
      const a = msg.auth;
      if (a && typeof a.id === 'string' && typeof a.secret === 'string' && a.id.length <= 64 && a.secret.length <= 64) {
        const auth = (await this.ctx.storage.get<(Auth | null)[]>('auth')) ?? [null, null];
        auth[r.seat] = { id: a.id, secret: a.secret };
        await this.ctx.storage.put('auth', auth);
      }
      this.reply(ws, { t: 'welcome', v: PROTOCOL_VERSION, seat: r.seat, token: r.token, view: core.view() });
      this.broadcast();
      await this.save();
      await this.report();
      return;
    }

    if (att.seat === undefined) return this.reply(ws, { t: 'error', code: 'not-joined', message: 'Non sei seduto a questo tavolo.' });
    // prima di tutto l'orologio: un tempo scaduto chiude la partita anche se l'allarme non è ancora suonato
    if (core.tick(Date.now())) {
      this.broadcast();
      await this.save();
      await this.rate();
    }
    if (msg.t === 'move') {
      const r = core.move(att.seat, msg.seq, msg.pos, msg.steps, msg.to, Date.now());
      if (!r.ok) {
        this.reply(ws, { t: 'error', code: r.code, message: r.message });
        // chi è rimasto indietro riceve lo stato corrente
        return this.reply(ws, { t: 'state', view: core.view() });
      }
    } else if (msg.t === 'say') {
      const i = Number(msg.i);
      if (!Number.isInteger(i) || i < 0 || i >= QUICK_MESSAGES.length) return this.reply(ws, { t: 'error', code: 'bad-message', message: 'Messaggio sconosciuto.' });
      const now = Date.now();
      if (att.said && now - att.said < SAY_GAP_MS) return;
      ws.serializeAttachment({ ...att, said: now } satisfies Attachment);
      return this.send({ t: 'said', seat: att.seat, i });
    } else if (msg.t === 'resign') {
      const r = core.resign(att.seat);
      if (!r.ok) return this.reply(ws, { t: 'error', code: r.code, message: r.message });
    } else if (msg.t === 'ready') {
      const r = core.ready(att.seat, randomUnit);
      if (!r.ok) return this.reply(ws, { t: 'error', code: r.code, message: r.message });
    } else return this.reply(ws, { t: 'error', code: 'bad-message', message: 'Messaggio sconosciuto.' });
    this.broadcast();
    await this.save();
    await this.rate();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const att = ws.deserializeAttachment() as Attachment | null;
    const core = await this.load();
    if (!core || att?.seat === undefined) return;
    const stillThere = this.ctx.getWebSockets().some((o) => o !== ws && (o.deserializeAttachment() as Attachment | null)?.seat === att.seat);
    if (stillThere) return;
    core.disconnect(att.seat, Date.now());
    this.broadcast();
    await this.save();
    await this.report();
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }

  async alarm(): Promise<void> {
    const core = await this.load();
    if (!core) return;
    if (core.tick(Date.now())) {
      this.broadcast();
      await this.report();
    }
    await this.save();
    await this.rate();
  }
}
