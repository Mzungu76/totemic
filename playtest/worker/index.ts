/**
 * Worker «makoka-playtest»: portale dei tester, area admin, versione playtest dell'app e API.
 *   /                 portale (asset statici)
 *   /admin/           area dell'autore (Cloudflare Access + controllo del gettone)
 *   /gioca/           app dei tester: solo con sessione valida, tester approvato e ultima versione delle condizioni accettata
 *   /api/pt/...       API del portale; /api/pt/admin/... solo admin
 *   /api/rooms, /api/queue/ws, /api/stats, /api/pt/play   partite fra tester (play.ts), solo tester entrati
 * I dati sono nel D1 «makoka-playtest»; i dati di produzione (Worker «totemic») non si toccano.
 */
import { checkAdmin } from './access';
import { adminApi } from './admin';
import { enterWithToken, publicApi, tokenFromLink } from './api';
import { acceptedVersion, ensureSchema, latestTerms } from './db';
import { defaultDeps, type Deps, type PtEnv } from './env';
import { fail, json, page, secure } from './http';
import { PLAY_PATHS, playApi } from './play';
import { getSession } from './session';
import { sameOrigin } from './validate';

const ROBOTS = 'User-agent: *\nDisallow: /\n';

/**
 * File che il browser deve poter leggere per installare l'app sul telefono, anche senza sessione (chi crea l'app sul telefono non manda i cookie):
 * manifest, service worker (senza cache: non contiene nulla) e icone. Non rivelano il gioco; tutto il resto di /gioca/ resta dietro l'accesso.
 */
const INSTALL_FILES = /^\/gioca\/(manifest\.webmanifest|sw\.js|pwa-192\.png|pwa-512\.png|pwa-maskable-512\.png|apple-touch-icon\.png|favicon\.png)$/;

/** Modulo per rientrare con il link personale: serve quando l'app installata si apre senza la sessione del browser (per esempio su iPhone). */
/** Le pagine con il modulo mandano l'origine con l'invio (con «no-referrer» il browser scrive `Origin: null` e il controllo contro le richieste di altri siti non potrebbe passare). */
const withForm = (res: Response): Response => secure(res, { 'Referrer-Policy': 'same-origin' });
const entraForm = '<form method="post" action="/gioca/entra"><label for="link">Incolla qui il tuo link personale</label><input id="link" name="link" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…/#/entra/…" required><button type="submit">Entra</button></form>';

const DENIED_HINT = {
  no_token: 'la richiesta non è passata da Cloudflare Access: controlla che l\'applicazione Access copra questo indirizzo e il percorso /admin',
  bad_token: 'il gettone di Access non corrisponde: controlla ACCESS_AUD e ACCESS_TEAM_DOMAIN',
  wrong_email: "l'email con cui hai fatto il login non è quella ammessa",
} as const;

export async function handle(request: Request, env: PtEnv, deps: Deps = defaultDeps): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  try {
    if (path === '/robots.txt') return secure(new Response(ROBOTS, { headers: { 'content-type': 'text/plain; charset=utf-8' } }));
    if (path === '/api/health') return json({ ok: true, app: 'makoka-playtest' });

    if (path === '/gioca') return secure(Response.redirect(`${url.origin}/gioca/${url.search}`, 302));
    if (path === '/admin') return secure(Response.redirect(`${url.origin}/admin/${url.search}`, 302));

    if (path.startsWith('/api/pt/admin/') || path === '/admin/' || path.startsWith('/admin/')) {
      const a = await checkAdmin(request, env, deps.now(), deps.fetch);
      if (!a.ok) {
        const msg = a.reason === 'not_configured' ? "L'area admin non è ancora configurata: servono Cloudflare Access (ACCESS_TEAM_DOMAIN e ACCESS_AUD) sul Worker." : `Accesso negato (${DENIED_HINT[a.reason]}${a.detail ? `; passo che non torna: ${a.detail}` : ''}).`;
        return path.startsWith('/api/') ? fail(a.reason === 'not_configured' ? 503 : 403, 'admin_negato', msg) : page('Area riservata', msg, undefined, a.reason === 'not_configured' ? 503 : 403);
      }
      if (path.startsWith('/api/')) {
        await ensureSchema(env.DB, deps.now());
        return await adminApi(request, env, deps, path.slice('/api/pt/admin'.length), a.email);
      }
      return secure(await env.ASSETS.fetch(request), { 'Cache-Control': 'no-store' });
    }

    if (PLAY_PATHS.test(path)) {
      await ensureSchema(env.DB, deps.now());
      return await playApi(request, env, deps.now(), path);
    }

    if (path.startsWith('/api/pt/')) {
      await ensureSchema(env.DB, deps.now());
      return await publicApi(request, env, deps, path.slice('/api/pt'.length));
    }
    if (path.startsWith('/api/')) return fail(404, 'non_trovato');

    if (INSTALL_FILES.test(path) && (request.method === 'GET' || request.method === 'HEAD')) {
      return secure(await env.ASSETS.fetch(request), { 'Cache-Control': path.endsWith('/sw.js') || path.endsWith('.webmanifest') ? 'no-cache' : 'public, max-age=3600' });
    }

    if (path === '/gioca/entra' && request.method === 'POST') {
      // modulo senza JavaScript: l'app installata può non avere la sessione del browser
      const home = { href: '/', label: 'Vai al portale' };
      if (!sameOrigin(request)) return page('Richiesta non valida', 'La richiesta arriva da un altro sito.', home, 403);
      await ensureSchema(env.DB, deps.now());
      const text = (await request.formData().catch(() => null))?.get('link');
      const r = await enterWithToken(env, tokenFromLink(typeof text === 'string' ? text : ''), deps.now(), url.protocol === 'https:');
      if (!r.ok) return withForm(page('Accesso riservato', r.message, undefined, r.status, entraForm));
      return secure(new Response(null, { status: 303, headers: { Location: `${url.origin}/gioca/`, 'Set-Cookie': r.cookie } }), { 'Cache-Control': 'no-store' });
    }

    if (path.startsWith('/gioca/')) {
      await ensureSchema(env.DB, deps.now());
      const s = await getSession(env.DB, request, deps.now());
      const home = { href: '/', label: 'Vai al portale' };
      if (!s || s.kind !== 'full') return withForm(page('Accesso riservato', 'Questa è la versione di prova di Makoka, riservata ai tester. Entra con il tuo link personale.', undefined, 401, `${entraForm}<p style="margin:0 0 14px;font-size:.9rem">Il link è quello che ti ha mandato l’autore.</p><a href="/">Vai al portale</a>`));
      if (s.tester.status !== 'approved') return page('Accesso non disponibile', s.tester.status === 'pending' ? 'La tua richiesta non è ancora stata approvata.' : 'Il tuo accesso al playtest non è attivo.', home);
      if ((await acceptedVersion(env.DB, s.tester.id)) < (await latestTerms(env.DB)).version) {
        return page('Condizioni aggiornate', "Il testo dell'accordo di riservatezza è cambiato: aprilo dal portale e accettalo di nuovo per continuare.", { href: '/#/area', label: "Apri l'area del tester" });
      }
      const res = await env.ASSETS.fetch(request);
      return secure(res, { 'Cache-Control': 'private, no-cache' });
    }

    return secure(await env.ASSETS.fetch(request));
  } catch (e) {
    console.error('playtest', e instanceof Error ? e.message : e);
    return path.startsWith('/api/') ? fail(500, 'errore_del_server', 'Errore del server.') : page('Errore', 'Qualcosa non ha funzionato: riprova fra poco.', undefined, 500);
  }
}
