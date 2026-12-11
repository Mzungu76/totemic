/**
 * Worker di Makoka: serve la PWA (asset statici) e le API di gioco online.
 *   GET  /api/health            controllo di salute
 *   POST /api/rooms             crea una stanza privata → { room }
 *   GET  /api/rooms/:code/ws    WebSocket verso la stanza (protocollo in src/online/protocol.ts)
 *   GET  /api/queue/ws          WebSocket della coda «Trova avversario»
 *   GET  /api/stats             quanti giocatori sono collegati → { online }
 *   POST /api/me                registra o aggiorna il giocatore → bravura, amici, inviti
 *   POST /api/friends           aggiunge o toglie un amico
 *   POST /api/invite            sfida un amico (o cancella un invito)
 *   GET  /api/board             i migliori della stagione
 * Ogni stanza è un Durable Object (MatchDO); la coda è un unico Durable Object (LobbyDO); i giocatori stanno in PlayersDO.
 */
import { officialConfig } from '../src/online/match';
import { ROOM_CODE_RE, type CreateRoomRequest, type CreateRoomResponse } from '../src/online/protocol';
import { newCode } from './util';

export { MatchDO } from './match-do';
export { LobbyDO } from './lobby-do';
export { PlayersDO } from './players-do';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') return Response.json({ ok: true, app: 'makoka' });

    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      const body = (await request.json().catch(() => null)) as CreateRoomRequest | null;
      if (!body?.config) return new Response('Richiesta non valida', { status: 400 });
      for (let i = 0; i < 5; i++) {
        const room = newCode();
        const res = await env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(new Request(`https://room/${room}/create`, { method: 'POST', body: JSON.stringify({ room, config: officialConfig(body.config) }) }));
        if (res.ok) return Response.json({ room } satisfies CreateRoomResponse);
        if (res.status !== 409) return new Response('Impossibile creare la stanza', { status: 500 });
      }
      return new Response('Impossibile creare la stanza', { status: 500 });
    }

    const ws = url.pathname.match(/^\/api\/rooms\/([A-Za-z0-9]{5})\/ws$/);
    if (ws) {
      const code = ws[1].toUpperCase();
      if (!ROOM_CODE_RE.test(code)) return new Response('Codice non valido', { status: 400 });
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request(`https://room/${code}/ws`, request));
    }
    if (url.pathname === '/api/queue/ws') return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(request);
    if (['/api/me', '/api/premium', '/api/friends', '/api/invite', '/api/board'].includes(url.pathname)) return env.PLAYERS.get(env.PLAYERS.idFromName('main')).fetch(request);
    if (url.pathname === '/api/stats') return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(new Request('https://lobby/stats'));
    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
