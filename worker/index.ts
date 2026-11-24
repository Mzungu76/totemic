/**
 * Worker: serve la PWA (asset statici) e le API.
 *   GET  /api/health            controllo di salute
 *   POST /api/rooms             crea una stanza di gioco online → { room, tokens }
 *   GET  /api/rooms/:code/ws    WebSocket verso la stanza (protocollo in src/online/protocol.ts)
 * Ogni stanza è un Durable Object (RoomDO).
 */
import type { CreateRoomRequest } from '../src/online/protocol';

export { RoomDO } from './room-do';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // niente 0/O/1/I

function newCode(): string {
  const b = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') return Response.json({ ok: true, app: 'totem-game' });

    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as CreateRoomRequest | null;
      if (!body) return new Response('Richiesta non valida', { status: 400 });
      const code = newCode();
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      return stub.fetch(new Request(new URL('/create', url), { method: 'POST', body: JSON.stringify({ ...body, code }) }));
    }

    const ws = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{5})\/ws$/);
    if (ws) {
      const stub = env.ROOMS.get(env.ROOMS.idFromName(ws[1]));
      return stub.fetch(request);
    }
    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
