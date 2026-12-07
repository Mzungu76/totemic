/**
 * Area admin: protetta da Cloudflare Access sul percorso /admin* e /api/pt/admin/*. Il Worker non si fida del percorso: controlla
 * comunque la firma, la scadenza, l'audience e l'emittente del gettone `Cf-Access-Jwt-Assertion`.
 * Senza ACCESS_TEAM_DOMAIN e ACCESS_AUD l'admin resta CHIUSO (tranne in locale con DEV_ADMIN=1, solo su localhost).
 */
import { b64urlDecode } from './crypto';
import type { PtEnv } from './env';

export type AdminCheck = { ok: true; email: string } | { ok: false; reason: 'not_configured' | 'no_token' | 'bad_token' | 'wrong_email' };

interface Jwk extends JsonWebKey {
  kid?: string;
}

const teamHost = (d: string): string => d.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');

const keyCache = new Map<string, { at: number; keys: Jwk[] }>();
const KEY_TTL = 10 * 60_000;

/** Chiavi pubbliche del team (`/cdn-cgi/access/certs`), in cache per 10 minuti; `force` le scarica di nuovo. */
export async function fetchAccessKeys(team: string, fetchFn: typeof fetch, now: number, force = false): Promise<Jwk[]> {
  const hit = keyCache.get(team);
  if (hit && !force && now - hit.at < KEY_TTL) return hit.keys;
  const res = await fetchFn(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`certs ${res.status}`);
  const keys = ((await res.json()) as { keys?: Jwk[] }).keys ?? [];
  keyCache.set(team, { at: now, keys });
  return keys;
}

export interface VerifyOptions {
  team: string;
  aud: string;
  nowSec: number;
  getKeys: (force: boolean) => Promise<Jwk[]>;
}

/** Verifica un gettone di Access (RS256). Restituisce l'email, o null se qualcosa non torna. */
export async function verifyAccessJwt(jwt: string, o: VerifyOptions): Promise<string | null> {
  const parts = jwt.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0]))) as { alg?: string; kid?: string };
    if (header.alg !== 'RS256' || !header.kid) return null;
    let key = (await o.getKeys(false)).find((k) => k.kid === header.kid);
    if (!key) key = (await o.getKeys(true)).find((k) => k.kid === header.kid); // chiavi ruotate
    if (!key) return null;
    const pub = await crypto.subtle.importKey('jwk', key, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const okSig = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, b64urlDecode(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!okSig) return null;
    const p = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1]))) as { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
    if (typeof p.exp !== 'number' || p.exp <= o.nowSec) return null;
    if (typeof p.nbf === 'number' && p.nbf > o.nowSec + 30) return null;
    const auds = Array.isArray(p.aud) ? p.aud : [p.aud];
    if (!auds.includes(o.aud)) return null;
    if (p.iss !== `https://${o.team}`) return null;
    return typeof p.email === 'string' && p.email ? p.email : null;
  } catch {
    return null;
  }
}

const isLocal = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

export async function checkAdmin(request: Request, env: PtEnv, now: number, fetchFn: typeof fetch): Promise<AdminCheck> {
  const url = new URL(request.url);
  if (env.DEV_ADMIN === '1' && isLocal(url.hostname)) return { ok: true, email: 'locale@localhost' };
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return { ok: false, reason: 'not_configured' };
  const jwt = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt) return { ok: false, reason: 'no_token' };
  const team = teamHost(env.ACCESS_TEAM_DOMAIN);
  const email = await verifyAccessJwt(jwt, { team, aud: env.ACCESS_AUD, nowSec: Math.floor(now / 1000), getKeys: (force) => fetchAccessKeys(team, fetchFn, now, force) });
  if (!email) return { ok: false, reason: 'bad_token' };
  if (env.ADMIN_EMAIL && env.ADMIN_EMAIL.trim().toLowerCase() !== email.toLowerCase()) return { ok: false, reason: 'wrong_email' };
  return { ok: true, email };
}
