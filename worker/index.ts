/**
 * Worker minimo: gli asset statici (la PWA) sono serviti direttamente da
 * Cloudflare. Il Worker risponde solo agli endpoint /api, oggi un controllo di
 * salute. Punto di estensione futuro per salvataggi cloud o stanze multiplayer
 * (Durable Objects + WebSocket), non implementati nell'MVP.
 */
export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') {
      return Response.json({ ok: true, app: 'totem-game' });
    }
    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
