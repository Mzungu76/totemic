/**
 * Area admin: protetta da Cloudflare Access sul percorso /admin* e /api/pt/admin/*. Il Worker non si fida del percorso: controlla
 * comunque la firma, la scadenza, l'audience e l'emittente del gettone `Cf-Access-Jwt-Assertion`.
 * Senza ACCESS_TEAM_DOMAIN e ACCESS_AUD l'admin resta CHIUSO (tranne in locale con DEV_ADMIN=1, solo su localhost).
 */
import { b64urlDecode } from './crypto';
import type { PtEnv } from './env';

export type AdminCheck = { ok: true; email: string } | { ok: false; reason: 'not_configured' | 'no_token' | 'bad_token' | 'wrong_email'; detail?: string };

interface Jwk extends JsonWebKey {
  kid?: string;
}

const teamHost = (d: string): string => d.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');

const keyCache = new Map<string, { at: number; keys: Jwk[] }>();
const KEY_TTL = 10 * 60_000;

/**
 * Chiavi pubbliche del team, in cache per 10 minuti; `force` le scarica di nuovo. Prova prima il dominio del team
 * (`https://<team>/cdn-cgi/access/certs`), poi, se indicato, lo stesso percorso sull'indirizzo protetto da Access
 * (Access lo serve anche lì). Le chiavi valgono solo per verificare la firma: emittente e audience sono controllati a parte.
 */
export async function fetchAccessKeys(team: string, fetchFn: typeof fetch, now: number, force = false, fallbackOrigin?: string): Promise<Jwk[]> {
  const hit = keyCache.get(team);
  if (hit && !force && now - hit.at < KEY_TTL) return hit.keys;
  const urls = [`https://${team}/cdn-cgi/access/certs`];
  if (fallbackOrigin) urls.push(`${fallbackOrigin}/cdn-cgi/access/certs`);
  const statuses: string[] = [];
  for (const u of urls) {
    try {
      const res = await fetchFn(u, { headers: { accept: 'application/json' } });
      if (res.ok) {
        const keys = ((await res.json()) as { keys?: Jwk[] }).keys ?? [];
        if (keys.length) {
          keyCache.set(team, { at: now, keys });
          return keys;
        }
        statuses.push('vuoto');
      } else statuses.push(String(res.status));
    } catch {
      statuses.push('rete');
    }
  }
  throw new Error(`certs ${statuses.join('/')}`);
}

export interface VerifyOptions {
  team: string;
  aud: string;
  nowSec: number;
  getKeys: (force: boolean) => Promise<Jwk[]>;
}

export type VerifyResult = { email: string } | { fail: string };

/** Come verifyAccessJwt, ma dice quale controllo non torna (solo il nome del passo, mai valori). */
export async function inspectAccessJwt(jwt: string, o: VerifyOptions): Promise<VerifyResult> {
  const parts = jwt.split('.');
  if (parts.length !== 3) return { fail: 'formato' };
  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0]))) as { alg?: string; kid?: string };
    if (header.alg !== 'RS256' || !header.kid) return { fail: 'algoritmo' };
    // prima i dati del gettone (niente rete), poi la firma: il gettone vale solo se passa tutto
    const p = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1]))) as { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
    if (typeof p.exp !== 'number' || p.exp <= o.nowSec) return { fail: 'scaduto' };
    if (typeof p.nbf === 'number' && p.nbf > o.nowSec + 30) return { fail: 'non ancora valido' };
    const auds = Array.isArray(p.aud) ? p.aud : [p.aud];
    if (!auds.includes(o.aud)) return { fail: 'ACCESS_AUD diverso dal tag dell\'applicazione' };
    if (p.iss !== `https://${o.team}`) return { fail: `ACCESS_TEAM_DOMAIN diverso dall'emittente (${typeof p.iss === 'string' ? p.iss.replace(/^https:\/\//, '').slice(0, 80) : '?'})` };
    let key = (await o.getKeys(false)).find((k) => k.kid === header.kid);
    if (!key) key = (await o.getKeys(true)).find((k) => k.kid === header.kid); // chiavi ruotate
    if (!key) return { fail: 'chiave non trovata tra quelle del team' };
    const pub = await crypto.subtle.importKey('jwk', key, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const okSig = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, b64urlDecode(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!okSig) return { fail: 'firma' };
    return typeof p.email === 'string' && p.email ? { email: p.email } : { fail: 'il gettone non contiene un\'email' };
  } catch (e) {
    return { fail: e instanceof Error && /^certs [\w/]+$/.test(e.message) ? `chiavi del team non scaricabili (${e.message})` : 'errore nel controllo' };
  }
}

/** Verifica un gettone di Access (RS256). Restituisce l'email, o null se qualcosa non torna. */
export async function verifyAccessJwt(jwt: string, o: VerifyOptions): Promise<string | null> {
  const r = await inspectAccessJwt(jwt, o);
  return 'email' in r ? r.email : null;
}

const isLocal = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

export async function checkAdmin(request: Request, env: PtEnv, now: number, fetchFn: typeof fetch): Promise<AdminCheck> {
  const url = new URL(request.url);
  if (env.DEV_ADMIN === '1' && isLocal(url.hostname)) return { ok: true, email: 'locale@localhost' };
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return { ok: false, reason: 'not_configured' };
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt) return { ok: false, reason: 'no_token' };
  const team = teamHost(env.ACCESS_TEAM_DOMAIN);
  const r = await inspectAccessJwt(jwt, { team, aud: env.ACCESS_AUD, nowSec: Math.floor(now / 1000), getKeys: (force) => fetchAccessKeys(team, fetchFn, now, force, url.origin) });
  if ('fail' in r) return { ok: false, reason: 'bad_token', detail: r.fail };
  const email = r.email;
  if (env.ADMIN_EMAIL && env.ADMIN_EMAIL.trim().toLowerCase() !== email.toLowerCase()) return { ok: false, reason: 'wrong_email' };
  return { ok: true, email };
}
