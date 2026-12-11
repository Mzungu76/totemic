/**
 * Il Durable Object unico per tutta la parte «chi c'è»:
 *  - la coda di «Trova avversario»: due giocatori con le stesse scelte (altezza e modalità) e bravura vicina vengono accoppiati;
 *    la fascia di bravura si allarga con l'attesa (src/online/queue.ts) e un allarme riprova ogni pochi secondi.
 *    Il lobby crea la stanza (MatchDO) e dice a entrambi il codice; poi si ricollegano alla stanza come per una stanza privata.
 *  - chi abbandona spesso le partite (server dei giocatori) entra in coda con un'attesa in più: fino ad allora non viene accoppiato.
 *  - il conteggio dei giocatori collegati (GET /stats): chi è in coda più chi siede a un tavolo (ogni stanza lo comunica qui).
 * Chi aspetta resta in un WebSocket in sospensione: se chiude, esce dalla coda da solo.
 */
import { DurableObject } from 'cloudflare:workers';
import { PROTOCOL_VERSION, type Auth, type MatchConfig, type QueueClientMsg, type QueueServerMsg, type StatsResponse } from '../src/online/protocol';
import { officialConfig } from '../src/online/match';
import { pairAll, pickOpponent, type QueueEntry } from '../src/online/queue';
import { newCode } from './util';

export interface Waiter extends QueueEntry {
  config: MatchConfig;
}

/** Ogni stanza dice quanti giocatori ha collegati; una voce vecchia (stanza dimenticata) non conta più. */
interface RoomCount {
  n: number;
  at: number;
}
const ROOM_TTL = 3 * 60 * 60_000;
const RETRY_MS = 3000;

export const keyOf = (c: MatchConfig) => `${c.height}-${c.mode}`;

export class LobbyDO extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/stats')) return Response.json({ online: await this.online() } satisfies StatsResponse, { headers: { 'cache-control': 'no-store' } });
    if (url.pathname.endsWith('/room') && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as { room?: string; n?: number } | null;
      if (body?.room) {
        if (body.n && body.n > 0) await this.ctx.storage.put(`room:${body.room}`, { n: Math.min(2, body.n), at: Date.now() } satisfies RoomCount);
        else await this.ctx.storage.delete(`room:${body.room}`);
      }
      return new Response(null, { status: 204 });
    }
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Serve un WebSocket', { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(this.attachFor(request));
    return new Response(null, { status: 101, webSocket: client });
  }

  private async online(): Promise<number> {
    const now = Date.now();
    const rooms = await this.ctx.storage.list<RoomCount>({ prefix: 'room:' });
    let n = 0;
    const old: string[] = [];
    for (const [k, v] of rooms) {
      if (now - v.at > ROOM_TTL) old.push(k);
      else n += v.n;
    }
    if (old.length) await this.ctx.storage.delete(old);
    return n + this.waiters().length;
  }

  private waiters(): { ws: WebSocket; w: Waiter }[] {
    return this.ctx
      .getWebSockets()
      .map((ws) => ({ ws, w: ws.deserializeAttachment() as Waiter | null }))
      .filter((x): x is { ws: WebSocket; w: Waiter } => typeof x.w?.key === 'string');
  }

  private reply(ws: WebSocket, msg: QueueServerMsg): void {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* già chiusa */
    }
  }

  /** Punti di aggancio per il playtest (playtest/worker/rooms.ts): cosa sa il Worker di chi si collega, regole, chiave della coda, stanza. */
  protected attachFor(_request: Request): unknown {
    return null;
  }
  protected configFor(msg: Extract<QueueClientMsg, { t: 'join' }>, _att: unknown): MatchConfig {
    return officialConfig(msg.config);
  }
  protected keyFor(config: MatchConfig, _att: unknown): string {
    return keyOf(config);
  }
  protected roomExtra(_w: Waiter): Record<string, unknown> {
    return {};
  }
  /** Chi può cercare un avversario in coda: sul server pubblico solo gli iscritti (premium). Il playtest ha le sue regole. */
  protected async admits(msg: Extract<QueueClientMsg, { t: 'join' }>, _att: unknown): Promise<boolean> {
    if (!msg.auth) return false;
    try {
      const res = await this.env.PLAYERS.get(this.env.PLAYERS.idFromName('main')).fetch(new Request('https://players/status', { method: 'POST', body: JSON.stringify(msg.auth) }));
      return res.ok && ((await res.json()) as { premium?: boolean }).premium === true;
    } catch {
      return false;
    }
  }
  /** La configurazione della stanza nata dalla coda: solo queste partite contano per la bravura. */
  protected roomConfig(w: Waiter): MatchConfig {
    return { ...w.config, queued: true };
  }
  protected async delayFor(msg: Extract<QueueClientMsg, { t: 'join' }>, _att: unknown): Promise<number> {
    return this.penalty(msg.auth);
  }

  /** Attesa in più per chi abbandona spesso (0 se non ha account o se il server dei giocatori non risponde). */
  private async penalty(auth: Auth | undefined): Promise<number> {
    if (!auth) return 0;
    try {
      const res = await this.env.PLAYERS.get(this.env.PLAYERS.idFromName('main')).fetch(new Request('https://players/penalty', { method: 'POST', body: JSON.stringify({ auth }) }));
      const d = res.ok ? ((await res.json()) as { delayMs?: number }) : null;
      return typeof d?.delayMs === 'number' && d.delayMs > 0 ? Math.min(120_000, d.delayMs) : 0;
    } catch {
      return 0;
    }
  }

  /** Crea la stanza per due giocatori e li manda lì. */
  private async match(a: WebSocket, b: WebSocket, w: Waiter): Promise<boolean> {
    const room = newCode();
    const res = await this.env.ROOMS.get(this.env.ROOMS.idFromName(room)).fetch(new Request(`https://room/${room}/create`, { method: 'POST', body: JSON.stringify({ ...this.roomExtra(w), room, config: this.roomConfig(w) }) }));
    if (!res.ok) return false;
    for (const w of [a, b]) {
      this.reply(w, { t: 'matched', room });
      w.serializeAttachment(null);
      w.close(1000, 'accoppiati');
    }
    return true;
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    let msg: QueueClientMsg;
    try {
      msg = JSON.parse(typeof data === 'string' ? data : new TextDecoder().decode(data)) as QueueClientMsg;
    } catch {
      return this.reply(ws, { t: 'error', message: 'Messaggio non valido.' });
    }
    if (msg.t === 'ping') return this.reply(ws, { t: 'pong' });
    if (msg.t === 'cancel') {
      ws.serializeAttachment(null);
      return ws.close(1000, 'annullato');
    }
    if (msg.t !== 'join' || msg.v !== PROTOCOL_VERSION) return this.reply(ws, { t: 'error', message: 'Versione del gioco diversa: aggiorna la pagina.' });
    const att = ws.deserializeAttachment() as Record<string, unknown> | null;
    if (!(await this.admits(msg, att))) return this.reply(ws, { t: 'error', code: 'premium', message: 'Le sfide online con altri giocatori sono per gli iscritti.' });
    const config: MatchConfig = this.configFor(msg, att);
    const r = Number(msg.profile?.rating);
    const delayMs = await this.delayFor(msg, att);
    const now = Date.now();
    const me: Waiter = { ...att, key: this.keyFor(config, att), config, rating: Number.isFinite(r) ? Math.max(400, Math.min(3000, Math.round(r))) : 1000, at: now + delayMs };
    const others = this.waiters().filter((x) => x.ws !== ws);
    const k = pickOpponent(me, others.map((x) => x.w), now);
    if (k >= 0 && (await this.match(ws, others[k].ws, me))) return;
    ws.serializeAttachment(me);
    this.reply(ws, delayMs ? { t: 'waiting', delayMs } : { t: 'waiting' });
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(now + RETRY_MS);
  }

  /** Ogni pochi secondi: la fascia di chi aspetta si è allargata, forse adesso qualcuno si può accoppiare. */
  async alarm(): Promise<void> {
    const list = this.waiters();
    if (list.length < 2) {
      if (list.length) await this.ctx.storage.setAlarm(Date.now() + RETRY_MS);
      return;
    }
    for (const [i, j] of pairAll(list.map((x) => x.w), Date.now())) await this.match(list[i].ws, list[j].ws, list[i].w);
    if (this.waiters().length) await this.ctx.storage.setAlarm(Date.now() + RETRY_MS);
  }

  async webSocketClose(): Promise<void> {
    /* chi chiude esce dalla coda: nessuno stato da pulire */
  }
}
