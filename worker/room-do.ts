/**
 * Stanza di gioco online: un Durable Object per partita.
 *  - È l'unico a conoscere le identità segrete: ogni giocatore riceve solo la propria vista (vedi src/online).
 *  - Parla WebSocket con il protocollo di src/online/protocol.ts, con la «hibernation API» (la stanza può dormire).
 *  - Muove i bot con un allarme, così la partita avanza anche se nessuno è collegato.
 *  - Persiste lo stato dopo ogni azione.
 *
 * Il controllo di ogni azione è in RoomHost/Room (testati in src/online); qui c'è solo il collegamento a Cloudflare.
 */
import { DurableObject } from 'cloudflare:workers';
import { RoomHost, type HostSnapshot } from '../src/online/host';
import { Room } from '../src/online/room';
import type { ClientMsg, CreateRoomRequest, CreateRoomResponse, ServerMsg } from '../src/online/protocol';

/**
 * Tempi dei bot, perché gli umani capiscano cosa succede: pensano un po', ANNUNCIANO la mossa (blocco evidenziato,
 * scatti che salgono), poi la compiono e lasciano il tempo di vederne l'effetto prima della mossa successiva.
 */
const BOT_THINK_MS = 1700;
const BOT_ANNOUNCE_MS = 1000;

interface Attachment {
  peer: string;
  seat?: number;
}

export class RoomDO extends DurableObject<Env> {
  private host: RoomHost | null = null;

  private async load(): Promise<RoomHost | null> {
    if (this.host) return this.host;
    const snap = await this.ctx.storage.get<HostSnapshot>('host');
    const code = await this.ctx.storage.get<string>('code');
    if (!snap || !code) return null;
    this.host = RoomHost.restore(snap, (peer, msg) => this.send(peer, msg), code);
    // dopo un risveglio i collegamenti ancora aperti tornano al loro posto
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (a?.seat !== undefined) this.host.attach(a.peer, a.seat);
    }
    return this.host;
  }

  private send(peer: string, msg: ServerMsg): void {
    for (const ws of this.ctx.getWebSockets()) {
      if ((ws.deserializeAttachment() as Attachment | null)?.peer === peer) ws.send(JSON.stringify(msg));
    }
  }

  private async save(): Promise<void> {
    if (!this.host) return;
    await this.ctx.storage.put('host', this.host.snapshot());
    // se tocca a un bot: prima pensa, poi annuncia, poi compie la mossa (due allarmi)
    if (this.host.room.nextBot() !== null) await this.ctx.storage.setAlarm(Date.now() + (this.host.room.hasPending ? BOT_ANNOUNCE_MS : BOT_THINK_MS));
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/create') && request.method === 'POST') {
      if (await this.ctx.storage.get('host')) return new Response('Stanza già creata', { status: 409 });
      const body = (await request.json()) as CreateRoomRequest & { code: string };
      if (!Array.isArray(body.seats) || body.seats.length < 2 || body.seats.length > 6) return new Response('Posti non validi', { status: 400 });
      const tokens = body.seats.map((s) => (s.kind === 'human' ? randomToken() : null));
      const seed = body.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
      this.host = new RoomHost(new Room({ seats: body.seats, seed }), tokens, (peer, msg) => this.send(peer, msg), body.code);
      await this.ctx.storage.put('code', body.code);
      await this.save();
      const res: CreateRoomResponse = { room: body.code, tokens };
      return Response.json(res);
    }
    if (url.pathname.endsWith('/ws') && request.headers.get('Upgrade') === 'websocket') {
      if (!(await this.load())) return new Response('Stanza inesistente', { status: 404 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ peer: crypto.randomUUID() } satisfies Attachment);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    const host = await this.load();
    const a = ws.deserializeAttachment() as Attachment;
    if (!host) return ws.close(1011, 'stanza inesistente');
    let msg: ClientMsg;
    try {
      msg = JSON.parse(typeof data === 'string' ? data : new TextDecoder().decode(data)) as ClientMsg;
    } catch {
      return this.send(a.peer, { t: 'error', code: 'bad-message', message: 'Messaggio non valido.' });
    }
    host.message(a.peer, msg);
    const seat = host.seatOf(a.peer);
    if (seat !== undefined && a.seat !== seat) ws.serializeAttachment({ ...a, seat } satisfies Attachment);
    await this.save();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const a = ws.deserializeAttachment() as Attachment | null;
    if (a) (await this.load())?.disconnect(a.peer);
  }

  async alarm(): Promise<void> {
    const host = await this.load();
    if (!host) return;
    host.advanceBot();
    await this.save();
  }
}

function randomToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
