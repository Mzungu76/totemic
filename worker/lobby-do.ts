/**
 * Coda per «Trova avversario»: due giocatori con le stesse scelte (altezza e formato) vengono accoppiati. Il lobby crea la
 * stanza (MatchDO) e dice a entrambi il codice; poi si ricollegano alla stanza come per una stanza privata.
 * Chi aspetta resta in un WebSocket in sospensione: se chiude, esce dalla coda da solo.
 */
import { DurableObject } from 'cloudflare:workers';
import { PROTOCOL_VERSION, type MatchConfig, type QueueClientMsg, type QueueServerMsg } from '../src/online/protocol';
import { newCode } from './util';

interface Waiter {
  key: string;
  config: MatchConfig;
}

const keyOf = (c: MatchConfig) => `${c.height}-${c.fmt}-${c.pie ? 'torta' : 'sorte'}`;

export class LobbyDO extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Serve un WebSocket', { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(null);
    return new Response(null, { status: 101, webSocket: client });
  }

  private reply(ws: WebSocket, msg: QueueServerMsg): void {
    ws.send(JSON.stringify(msg));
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
    const height = Number.isInteger(msg.config?.height) && msg.config.height >= 3 && msg.config.height <= 6 ? msg.config.height : 6;
    const config: MatchConfig = { height, fmt: msg.config?.fmt === 'single' ? 'single' : 'bo3', pie: msg.config?.pie === true };
    const me: Waiter = { key: keyOf(config), config };
    const other = this.ctx.getWebSockets().find((w) => {
      if (w === ws) return false;
      const a = w.deserializeAttachment() as Waiter | null;
      return a?.key === me.key;
    });
    if (!other) {
      ws.serializeAttachment(me);
      return this.reply(ws, { t: 'waiting' });
    }
    const room = newCode();
    const res = await this.env.ROOMS.get(this.env.ROOMS.idFromName(room)).fetch(new Request(`https://room/${room}/create`, { method: 'POST', body: JSON.stringify({ room, config }) }));
    if (!res.ok) return this.reply(ws, { t: 'error', message: 'Non riesco a creare la partita. Riprova.' });
    for (const w of [ws, other]) {
      this.reply(w, { t: 'matched', room });
      w.serializeAttachment(null);
      w.close(1000, 'accoppiati');
    }
  }

  async webSocketClose(): Promise<void> {
    /* chi chiude esce dalla coda: nessuno stato da pulire */
  }
}
