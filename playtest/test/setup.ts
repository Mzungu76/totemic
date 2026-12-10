/** Il Worker del playtest in vitest: D1 in memoria, asset e Durable Object finti, un orologio fermo e browser con i loro cookie. */
import { handle } from '../worker';
import { defaultDeps, type Deps, type PtEnv } from '../worker/env';
import { memoryD1 } from './d1-shim';

/** Una richiesta arrivata a un Durable Object finto: nome dell'oggetto, indirizzo, intestazioni e corpo. */
export interface DoCall {
  name: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

/** Durable Object finto: registra le richieste e risponde 200 (`{ room }` alla creazione di una stanza). */
function fakeNamespace(log: DoCall[]): DurableObjectNamespace {
  return {
    idFromName: (name: string) => ({ name }),
    get: (id: { name: string }) => ({
      fetch: async (r: Request) => {
        log.push({ name: id.name, url: r.url, headers: Object.fromEntries(r.headers), body: await r.text() });
        return Response.json({ ok: true, name: id.name });
      },
    }),
  } as unknown as DurableObjectNamespace;
}

export const HOST = 'https://playtest.example';

export function setup(extra: Partial<PtEnv> = {}, deps: Partial<Deps> = {}) {
  const rooms: DoCall[] = [];
  const lobby: DoCall[] = [];
  const env: PtEnv = {
    DB: memoryD1(),
    ASSETS: { fetch: async (r: Request) => new Response(`asset:${new URL(r.url).pathname}`, { headers: { 'content-type': 'text/html' } }) } as unknown as Fetcher,
    ROOMS: fakeNamespace(rooms),
    LOBBY: fakeNamespace(lobby),
    DEV_ADMIN: '1',
    ...extra,
  };
  const clock = { t: 1_800_000_000_000 };
  // numeri dei tester in ordine (T-001, T-002, …) salvo `rand` diverso nel test
  const d: Deps = { ...defaultDeps, now: () => clock.t, rand: () => 0, ...deps };
  /** Una sessione di browser: tiene il cookie. */
  const browser = (base = HOST) => {
    let cookie = '';
    return {
      async call(path: string, o: { method?: string; body?: unknown; form?: Record<string, string>; headers?: Record<string, string>; base?: string } = {}) {
        const headers: Record<string, string> = { ...o.headers };
        if (cookie) headers.cookie = cookie;
        if (o.body !== undefined) headers['content-type'] = 'application/json';
        if (o.form) headers['content-type'] = 'application/x-www-form-urlencoded';
        const payload = o.form ? new URLSearchParams(o.form).toString() : o.body === undefined ? undefined : JSON.stringify(o.body);
        const res = await handle(new Request(`${o.base ?? base}${path}`, { method: o.method ?? (payload !== undefined ? 'POST' : 'GET'), headers, body: payload }), env, d);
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
  return { env, clock, browser, admin, rooms, lobby };
}

export const SIGNUP = { name: 'Giulia Rossi', email: 'giulia@example.com', privacy: true, nda: true };
export const tokenOf = (link: string) => link.split('/#/entra/')[1];

