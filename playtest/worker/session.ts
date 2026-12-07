/** Cookie di sessione dei tester (`pt_session`): HttpOnly, SameSite=Lax, Secure su https, 30 giorni. Sul server resta solo l'hash. */
import { randomToken, sha256Hex } from './crypto';
import { many, one, run, type TesterRow } from './db';

export const COOKIE = 'pt_session';
export const SESSION_DAYS = 30;
const DAY = 86_400_000;

export type SessionKind = 'request' | 'full';
export interface Session {
  hash: string;
  kind: SessionKind;
  tester: TesterRow;
}

export function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get('cookie');
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export const cookieHeader = (token: string, secure: boolean, maxAgeSec = SESSION_DAYS * 86_400): string =>
  `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
export const clearCookieHeader = (secure: boolean): string => cookieHeader('', secure, 0);

/** Apre una sessione per il tester e restituisce il valore del cookie. */
export async function createSession(db: D1Database, testerId: number, kind: SessionKind, now: number): Promise<string> {
  const token = randomToken();
  await run(db, 'INSERT INTO login_sessions (hash, tester_id, kind, created_at, expires_at) VALUES (?, ?, ?, ?, ?)', await sha256Hex(token), testerId, kind, now, now + SESSION_DAYS * DAY);
  // pulizia delle sessioni scadute (a caso, per non pesare su ogni richiesta)
  if (Math.random() < 0.05) await run(db, 'DELETE FROM login_sessions WHERE expires_at < ?', now);
  return token;
}

/** La sessione della richiesta, se valida e se il tester non è stato cancellato. */
export async function getSession(db: D1Database, request: Request, now: number): Promise<Session | null> {
  const token = readCookie(request, COOKIE);
  if (!token || token.length < 20 || token.length > 100) return null;
  const hash = await sha256Hex(token);
  const s = await one<{ kind: SessionKind; expires_at: number; tester_id: number }>(db, 'SELECT kind, expires_at, tester_id FROM login_sessions WHERE hash = ?', hash);
  if (!s || s.expires_at <= now) return null;
  const tester = await one<TesterRow>(db, 'SELECT * FROM testers WHERE id = ?', s.tester_id);
  if (!tester || tester.status === 'deleted') return null;
  return { hash, kind: s.kind, tester };
}

export async function endSession(db: D1Database, hash: string): Promise<void> {
  await run(db, 'DELETE FROM login_sessions WHERE hash = ?', hash);
}

export async function endAllSessions(db: D1Database, testerId: number): Promise<void> {
  await run(db, 'DELETE FROM login_sessions WHERE tester_id = ?', testerId);
}

/** Per le prove: quante sessioni ha un tester. */
export async function sessionCount(db: D1Database, testerId: number): Promise<number> {
  return (await many<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM login_sessions WHERE tester_id = ?', testerId))[0]?.n ?? 0;
}
