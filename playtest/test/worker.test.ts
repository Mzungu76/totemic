import { generateKeyPairSync, createSign } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { handle } from '../worker';
import { fetchAccessKeys, verifyAccessJwt } from '../worker/access';
import { defaultDeps, type Deps, type PtEnv } from '../worker/env';
import { MAGIC_MINUTES, SIGNUP_PER_IP_HOUR } from '../worker/api';
import { memoryD1 } from './d1-shim';

const HOST = 'https://playtest.example';

function setup(extra: Partial<PtEnv> = {}, deps: Partial<Deps> = {}) {
  const env: PtEnv = {
    DB: memoryD1(),
    ASSETS: { fetch: async (r: Request) => new Response(`asset:${new URL(r.url).pathname}`, { headers: { 'content-type': 'text/html' } }) } as unknown as Fetcher,
    DEV_ADMIN: '1',
    ...extra,
  };
  const clock = { t: 1_800_000_000_000 };
  const d: Deps = { ...defaultDeps, now: () => clock.t, ...deps };
  /** Una sessione di browser: tiene il cookie. */
  const browser = (base = HOST) => {
    let cookie = '';
    return {
      async call(path: string, o: { method?: string; body?: unknown; headers?: Record<string, string>; base?: string } = {}) {
        const headers: Record<string, string> = { ...o.headers };
        if (cookie) headers.cookie = cookie;
        if (o.body !== undefined) headers['content-type'] = 'application/json';
        const res = await handle(new Request(`${o.base ?? base}${path}`, { method: o.method ?? (o.body !== undefined ? 'POST' : 'GET'), headers, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), env, d);
        const set = res.headers.get('set-cookie');
        if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
        return res;
      },
      get cookie() {
        return cookie;
      },
    };
  };
  /** L'admin: in locale (DEV_ADMIN) sull'indirizzo localhost. */
  const admin = () => {
    const b = browser('http://localhost:8787');
    return { get: (p: string) => b.call(`/api/pt/admin${p}`), post: (p: string, body: unknown = {}) => b.call(`/api/pt/admin${p}`, { body }), del: (p: string) => b.call(`/api/pt/admin${p}`, { method: 'DELETE' }) };
  };
  return { env, clock, browser, admin };
}

const SIGNUP = { name: 'Giulia Rossi', email: 'giulia@example.com', privacy: true, nda: true };
const tokenOf = (link: string) => link.split('/#/entra/')[1];

describe('iscrizione e accesso', () => {
  it('iscrizione → approvazione → link personale → /gioca/', async () => {
    const { browser, admin } = setup();
    const b = browser();
    // prima di tutto: senza accesso /gioca/ è chiuso
    expect((await b.call('/gioca/')).status).toBe(401);

    expect((await b.call('/api/pt/signup', { body: SIGNUP })).status).toBe(200);
    const me = (await (await b.call('/api/pt/me')).json()) as { status: string; kind: string; code: string; needsTerms: boolean };
    expect(me).toMatchObject({ status: 'pending', kind: 'request', code: 'T-001', needsTerms: false });
    // la sessione della richiesta non apre il gioco
    expect((await b.call('/gioca/')).status).toBe(401);

    const a = admin();
    const list = (await (await a.get('/testers?status=pending')).json()) as { testers: { id: number; email: string }[] };
    expect(list.testers).toHaveLength(1);
    expect(list.testers[0].email).toBe('giulia@example.com');
    const approved = (await (await a.post(`/testers/${list.testers[0].id}/approve`)).json()) as { link: string };
    expect(approved.link).toMatch(/\/#\/entra\/[\w-]{40,}$/);

    // il tester apre il link da un altro browser (cookie nuovo)
    const t = browser();
    const enter = await t.call('/api/pt/enter', { body: { token: tokenOf(approved.link) } });
    expect(enter.status).toBe(200);
    const cookie = enter.headers.get('set-cookie')!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/Max-Age=2592000/);
    const game = await t.call('/gioca/');
    expect(game.status).toBe(200);
    expect(await game.text()).toBe('asset:/gioca/');
    expect(game.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(game.headers.get('cache-control')).toBe('private, no-cache');
    // il link personale si può riusare (altro dispositivo)
    expect((await browser().call('/api/pt/enter', { body: { token: tokenOf(approved.link) } })).status).toBe(200);
  });

  it('un non approvato non entra: in attesa, rifiutato, bloccato', async () => {
    const { browser, admin } = setup();
    const a = admin();
    const b = browser();
    await b.call('/api/pt/signup', { body: SIGNUP });
    expect((await b.call('/gioca/')).status).toBe(401);
    // rifiutato: anche con un link, non si entra
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
    await a.post(`/testers/${id}/reject`);
    const r = await browser().call('/api/pt/enter', { body: { token: tokenOf(link) } });
    expect(r.status).toBe(403);
    // approvato, entra, poi bloccato: /gioca/ si chiude subito e le sessioni cadono
    await a.post(`/testers/${id}/approve`);
    const { link: link2 } = (await (await a.post(`/testers/${id}/link`)).json()) as { link: string };
    const t = browser();
    expect((await t.call('/api/pt/enter', { body: { token: tokenOf(link2) } })).status).toBe(200);
    expect((await t.call('/gioca/')).status).toBe(200);
    await a.post(`/testers/${id}/block`);
    expect((await t.call('/gioca/')).status).toBe(401);
    expect((await browser().call('/api/pt/enter', { body: { token: tokenOf(link2) } })).status).toBe(403);
    // sbloccato: serve il nuovo link
    const un = (await (await a.post(`/testers/${id}/unblock`)).json()) as { link: string };
    expect((await browser().call('/api/pt/enter', { body: { token: tokenOf(un.link) } })).status).toBe(200);
  });

  it('rigenerare il link revoca il precedente', async () => {
    const { browser, admin } = setup();
    const a = admin();
    await browser().call('/api/pt/signup', { body: SIGNUP });
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    const first = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
    const second = (await (await a.post(`/testers/${id}/link`)).json()) as { link: string };
    expect(second.link).not.toBe(first.link);
    expect((await browser().call('/api/pt/enter', { body: { token: tokenOf(first.link) } })).status).toBe(403);
    expect((await browser().call('/api/pt/enter', { body: { token: tokenOf(second.link) } })).status).toBe(200);
  });

  it("l'iscrizione chiede privacy e accordo, e non rivela chi è già iscritto", async () => {
    const { browser } = setup();
    const b = browser();
    expect((await b.call('/api/pt/signup', { body: { ...SIGNUP, nda: false } })).status).toBe(400);
    expect((await b.call('/api/pt/signup', { body: { ...SIGNUP, privacy: false } })).status).toBe(400);
    expect((await b.call('/api/pt/signup', { body: { ...SIGNUP, email: 'non-una-email' } })).status).toBe(400);
    expect((await b.call('/api/pt/signup', { body: { ...SIGNUP, name: '   ' } })).status).toBe(400);
    const first = await b.call('/api/pt/signup', { body: SIGNUP });
    const again = await browser().call('/api/pt/signup', { body: { ...SIGNUP, email: 'GIULIA@example.com ' } });
    expect(await again.json()).toEqual(await first.json());
    expect(again.headers.get('set-cookie')).toBeNull(); // chi riscrive un'email già iscritta non ottiene una sessione
  });

  it("limita le richieste dallo stesso indirizzo", async () => {
    const { browser } = setup();
    for (let i = 0; i < SIGNUP_PER_IP_HOUR; i++) {
      const r = await browser().call('/api/pt/signup', { body: { ...SIGNUP, email: `t${i}@example.com` }, headers: { 'CF-Connecting-IP': '203.0.113.9' } });
      expect(r.status).toBe(200);
    }
    const r = await browser().call('/api/pt/signup', { body: { ...SIGNUP, email: 'altro@example.com' }, headers: { 'CF-Connecting-IP': '203.0.113.9' } });
    expect(r.status).toBe(429);
    expect((await browser().call('/api/pt/signup', { body: { ...SIGNUP, email: 'altro@example.com' }, headers: { 'CF-Connecting-IP': '203.0.113.10' } })).status).toBe(200);
  });

  it('rifiuta le richieste che arrivano da un altro sito', async () => {
    const { browser } = setup();
    const r = await browser().call('/api/pt/signup', { body: SIGNUP, headers: { origin: 'https://sito-cattivo.example' } });
    expect(r.status).toBe(403);
    expect((await browser().call('/api/pt/signup', { body: SIGNUP, headers: { origin: HOST } })).status).toBe(200);
  });
});

describe('accordo di riservatezza', () => {
  it("si salva l'accettazione con versione, ora, IP e user agent; con una nuova versione si riaccetta prima di giocare", async () => {
    const { browser, admin, clock } = setup();
    const a = admin();
    const t = browser();
    await t.call('/api/pt/signup', { body: SIGNUP, headers: { 'CF-Connecting-IP': '198.51.100.7', 'User-Agent': 'ProvaBrowser/1.0' } });
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
    await t.call('/api/pt/enter', { body: { token: tokenOf(link) } });
    expect((await t.call('/gioca/')).status).toBe(200);

    const acc = (await (await a.get('/acceptances')).json()) as { acceptances: { code: string; version: number; acceptedAt: number; ip: string; userAgent: string }[] };
    expect(acc.acceptances).toEqual([{ code: 'T-001', version: 1, acceptedAt: clock.t, ip: '198.51.100.7', userAgent: 'ProvaBrowser/1.0' }]);

    // l'autore pubblica la versione 2
    const text = 'Nuove condizioni del playtest: '.padEnd(80, 'x');
    expect((await (await a.post('/terms', { text })).json()) as { version: number }).toEqual({ ok: true, version: 2 });
    expect((await a.post('/terms', { text })).status).toBe(409); // uguale alla versione attuale: niente nuova versione
    const gate = await t.call('/gioca/');
    expect(gate.status).toBe(403);
    expect(await gate.text()).toContain('Condizioni aggiornate');
    const me = (await (await t.call('/api/pt/me')).json()) as { needsTerms: boolean; termsVersion: number };
    expect(me).toMatchObject({ needsTerms: true, termsVersion: 2 });
    // accettare una versione vecchia non basta
    expect((await t.call('/api/pt/accept', { body: { version: 1 } })).status).toBe(409);
    clock.t += 5000;
    expect((await t.call('/api/pt/accept', { body: { version: 2 } })).status).toBe(200);
    expect((await t.call('/gioca/')).status).toBe(200);

    const csv = await (await a.get('/acceptances.csv')).text();
    const lines = csv.replace('﻿', '').trim().split('\r\n');
    expect(lines[0]).toBe('codice;versione;accettato_il;ip;user_agent');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('T-001;2;');
    expect(csv).not.toContain('giulia@example.com'); // negli export solo il codice anonimo
  });

  it('il testo corrente è pubblico e il promemoria si conferma una volta sola', async () => {
    const { browser, admin } = setup();
    const t = browser();
    const terms = (await (await t.call('/api/pt/terms')).json()) as { version: number; text: string };
    expect(terms.version).toBe(1);
    expect(terms.text).toContain('Riservatezza');
    await t.call('/api/pt/signup', { body: SIGNUP });
    const a = admin();
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
    const g = browser();
    await g.call('/api/pt/enter', { body: { token: tokenOf(link) } });
    expect(((await (await g.call('/api/pt/me')).json()) as { noticeAck: boolean }).noticeAck).toBe(false);
    await g.call('/api/pt/notice', { body: {} });
    expect(((await (await g.call('/api/pt/me')).json()) as { noticeAck: boolean }).noticeAck).toBe(true);
    // nome e volto del tester (account di gioco separato)
    expect((await g.call('/api/pt/profile', { body: { nick: 'Lupo', face: 12 } })).status).toBe(200);
    expect((await g.call('/api/pt/profile', { body: { nick: 'Lupo', face: 99 } })).status).toBe(400);
    expect(await (await g.call('/api/pt/me')).json()).toMatchObject({ nick: 'Lupo', face: 12 });
  });
});

describe('link magico per email', () => {
  const mailEnv = { RESEND_API_KEY: 're_test', MAIL_FROM: 'Makoka <playtest@example.com>' };

  it("senza chiave e mittente non parte nessuna email e il portale lo sa", async () => {
    const fetchMock = vi.fn();
    const { browser, admin } = setup({}, { fetch: fetchMock as unknown as typeof fetch });
    await browser().call('/api/pt/signup', { body: SIGNUP });
    const a = admin();
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    await a.post(`/testers/${id}/approve`);
    const r = (await (await browser().call('/api/pt/login-link', { body: { email: SIGNUP.email } })).json()) as { mailEnabled: boolean };
    expect(r.mailEnabled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await a.post(`/testers/${id}/send-link`)).status).toBe(409);
  });

  it('manda il link con Resend, vale 15 minuti ed è monouso; per chi non è approvato non parte nulla', async () => {
    const sent: { to: string[]; text: string; from: string }[] = [];
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toBe('https://api.resend.com/emails');
      expect((init?.headers as Record<string, string>).authorization).toBe('Bearer re_test');
      sent.push(JSON.parse(String(init?.body)));
      return new Response('{}', { status: 200 });
    });
    const { browser, admin, clock } = setup(mailEnv, { fetch: fetchMock as unknown as typeof fetch });
    const a = admin();
    await browser().call('/api/pt/signup', { body: SIGNUP });
    // ancora in attesa: nessuna email (e la risposta è la stessa)
    expect(await (await browser().call('/api/pt/login-link', { body: { email: SIGNUP.email } })).json()).toEqual({ ok: true, mailEnabled: true });
    expect(sent).toHaveLength(0);
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    await a.post(`/testers/${id}/approve`);
    await browser().call('/api/pt/login-link', { body: { email: 'sconosciuto@example.com' } });
    expect(sent).toHaveLength(0);

    await browser().call('/api/pt/login-link', { body: { email: SIGNUP.email } });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toEqual(['giulia@example.com']);
    expect(sent[0].from).toBe('Makoka <playtest@example.com>');
    const token = sent[0].text.match(/\/#\/entra\/([\w-]+)/)![1];
    // una seconda richiesta subito dopo non rimanda l'email
    await browser().call('/api/pt/login-link', { body: { email: SIGNUP.email } });
    expect(sent).toHaveLength(1);

    const t = browser();
    expect((await t.call('/api/pt/enter', { body: { token } })).status).toBe(200);
    expect((await t.call('/gioca/')).status).toBe(200);
    expect((await browser().call('/api/pt/enter', { body: { token } })).status).toBe(403); // monouso

    clock.t += 2 * 60_000;
    await browser().call('/api/pt/login-link', { body: { email: SIGNUP.email } });
    expect(sent).toHaveLength(2);
    const token2 = sent[1].text.match(/\/#\/entra\/([\w-]+)/)![1];
    clock.t += (MAGIC_MINUTES + 1) * 60_000;
    expect((await browser().call('/api/pt/enter', { body: { token: token2 } })).status).toBe(403); // scaduto
  });

  it("l'admin può mandare il link personale per email", async () => {
    const sent: { text: string }[] = [];
    const fetchMock = vi.fn(async (_u: unknown, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)));
      return new Response('{}');
    });
    const { browser, admin } = setup(mailEnv, { fetch: fetchMock as unknown as typeof fetch });
    const a = admin();
    await browser().call('/api/pt/signup', { body: SIGNUP });
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    await a.post(`/testers/${id}/approve`);
    expect(await (await a.post(`/testers/${id}/send-link`)).json()).toEqual({ ok: true, sent: true });
    expect((await browser().call('/api/pt/enter', { body: { token: sent[0].text.match(/\/#\/entra\/([\w-]+)/)![1] } })).status).toBe(200);
  });
});

describe('admin', () => {
  it("è chiuso se Access non è configurato, e il salto per le prove vale solo su localhost", async () => {
    const closed = setup({ DEV_ADMIN: undefined });
    const b = closed.browser(HOST);
    expect((await b.call('/api/pt/admin/testers')).status).toBe(503);
    const page = await b.call('/admin/');
    expect(page.status).toBe(503);
    expect(await page.text()).toContain('Cloudflare Access');
    // DEV_ADMIN su un indirizzo pubblico non apre nulla
    const dev = setup({ DEV_ADMIN: '1' });
    expect((await dev.browser(HOST).call('/api/pt/admin/testers')).status).toBe(503);
    expect((await dev.browser('http://localhost:8787').call('/api/pt/admin/testers')).status).toBe(200);
    expect((await dev.browser('http://localhost:8787').call('/admin/')).status).toBe(200);
  });

  it('le API admin non si aprono con il cookie di un tester', async () => {
    const { browser, admin } = setup({ DEV_ADMIN: undefined, ACCESS_TEAM_DOMAIN: 'x.cloudflareaccess.com', ACCESS_AUD: 'aud' });
    const t = browser();
    await t.call('/api/pt/signup', { body: SIGNUP });
    expect((await t.call('/api/pt/admin/testers')).status).toBe(403);
    expect(admin).toBeTypeOf('function');
  });

  it('convalida il gettone di Cloudflare Access: firma, audience, emittente, scadenza', async () => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const team = 'mansetti.cloudflareaccess.com';
    const nowSec = 1_800_000_000;
    const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const sign = (payload: Record<string, unknown>, key = privateKey, header: Record<string, unknown> = { alg: 'RS256', kid: 'k1' }) => {
      const body = `${b64(header)}.${b64(payload)}`;
      return `${body}.${createSign('RSA-SHA256').update(body).sign(key).toString('base64url')}`;
    };
    const good = { aud: ['AUD1'], iss: `https://${team}`, exp: nowSec + 600, email: 'autore@example.com' };
    const check = (jwt: string) => verifyAccessJwt(jwt, { team, aud: 'AUD1', nowSec, getKeys: async () => [jwk as never] });
    expect(await check(sign(good))).toBe('autore@example.com');
    expect(await check(sign({ ...good, aud: 'AUD1' }))).toBe('autore@example.com'); // audience come stringa
    expect(await check(sign({ ...good, aud: ['ALTRO'] }))).toBeNull();
    expect(await check(sign({ ...good, iss: 'https://altro.cloudflareaccess.com' }))).toBeNull();
    expect(await check(sign({ ...good, exp: nowSec - 1 }))).toBeNull();
    expect(await check(sign(good, other.privateKey))).toBeNull(); // firmato con un'altra chiave
    expect(await check(sign(good, privateKey, { alg: 'none', kid: 'k1' }))).toBeNull();
    expect(await check(sign(good, privateKey, { alg: 'RS256', kid: 'sconosciuta' }))).toBeNull();
    expect(await check('a.b')).toBeNull();
    // firma alterata: cambia un carattere in mezzo (l'ultimo porta anche bit di riempimento e a volte non cambia la firma)
    const jwt = sign(good);
    const i = jwt.lastIndexOf('.') + 10;
    expect(await check(jwt.slice(0, i) + (jwt[i] === 'A' ? 'B' : 'A') + jwt.slice(i + 1))).toBeNull();
  });

  it('scarica le chiavi di Access dal dominio del team o, se risponde male, dall\'indirizzo protetto', async () => {
    const calls: string[] = [];
    const fetchFn = (async (u: string) => {
      calls.push(u);
      return u.startsWith('https://squadra-a.') ? new Response('no', { status: 404 }) : Response.json({ keys: [{ kid: 'k1' }] });
    }) as unknown as typeof fetch;
    const keys = await fetchAccessKeys('squadra-a.cloudflareaccess.com', fetchFn, 1, true, 'https://pt.example.dev');
    expect(keys.map((k) => k.kid)).toEqual(['k1']);
    expect(calls).toEqual(['https://squadra-a.cloudflareaccess.com/cdn-cgi/access/certs', 'https://pt.example.dev/cdn-cgi/access/certs']);
    const never = (async () => new Response('no', { status: 404 })) as unknown as typeof fetch;
    await expect(fetchAccessKeys('squadra-b.cloudflareaccess.com', never, 1, true, 'https://pt.example.dev')).rejects.toThrow('certs 404/404');
  });

  it("cancellare un tester lo anonimizza e chiude le sue sessioni", async () => {
    const { browser, admin } = setup();
    const a = admin();
    const t = browser();
    await t.call('/api/pt/signup', { body: SIGNUP });
    const id = ((await (await a.get('/testers')).json()) as { testers: { id: number }[] }).testers[0].id;
    const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
    await t.call('/api/pt/enter', { body: { token: tokenOf(link) } });
    expect((await t.call('/gioca/')).status).toBe(200);
    expect((await a.del(`/testers/${id}`)).status).toBe(200);
    expect((await t.call('/gioca/')).status).toBe(401);
    expect((await browser().call('/api/pt/enter', { body: { token: tokenOf(link) } })).status).toBe(403);
    expect(((await (await a.get('/testers')).json()) as { testers: unknown[] }).testers).toHaveLength(0);
    // la stessa email può iscriversi di nuovo (e prende un codice nuovo)
    await browser().call('/api/pt/signup', { body: SIGNUP });
    const again = ((await (await a.get('/testers')).json()) as { testers: { code: string }[] }).testers;
    expect(again.map((x) => x.code)).toEqual(['T-002']);
    expect((await a.get('/acceptances.csv').then((r) => r.text())).includes('T-001')).toBe(false);
  });

  it('esce con nessuna sessione dopo il logout', async () => {
    const { browser } = setup();
    const t = browser();
    await t.call('/api/pt/signup', { body: SIGNUP });
    expect((await t.call('/api/pt/me')).status).toBe(200);
    await t.call('/api/pt/logout', { body: {} });
    expect((await t.call('/api/pt/me')).status).toBe(401);
  });
});

describe('intestazioni e percorsi', () => {
  it('robots.txt esclude tutto; le risposte non si indicizzano', async () => {
    const { browser } = setup();
    const b = browser();
    expect(await (await b.call('/robots.txt')).text()).toBe('User-agent: *\nDisallow: /\n');
    const me = await b.call('/api/pt/me');
    expect(me.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(me.headers.get('cache-control')).toBe('no-store');
    expect((await b.call('/gioca')).headers.get('location')).toBe(`${HOST}/gioca/`);
    expect((await b.call('/api/altro')).status).toBe(404);
  });
});
