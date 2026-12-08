/** Accesso al D1: schema (applicato da solo), righe tipizzate e piccole scorciatoie. */
import { MIGRATIONS } from '../migrations';
import { cryptoRand } from './env';
import { DEFAULT_TERMS } from './terms';

export type TesterStatus = 'pending' | 'approved' | 'rejected' | 'blocked' | 'deleted';

export interface TesterRow {
  id: number;
  email: string;
  name: string;
  nick: string | null;
  face: number | null;
  status: TesterStatus;
  privacy_at: number;
  admin_note: string;
  notice_ack_at: number | null;
  created_at: number;
  last_login_at: number | null;
  /** Numero del tester (1–999), casuale e unico: il codice è `T-` + numero. */
  num: number;
  credit_mode: 'no' | 'name' | 'nick';
  credit_text: string | null;
  credit_at: number | null;
}

/** Codice anonimo che compare nelle statistiche, negli export e nella filigrana: `T-` + il numero del tester (T-427). */
export const testerCode = (num: number): string => `T-${String(num).padStart(3, '0')}`;

export const MAX_TESTERS = 999;

/** Un numero libero da 1 a 999 a partire da uno estratto a caso (poi il successivo libero, in giro); null se sono finiti. */
export async function pickNumber(db: D1Database, rand: () => number): Promise<number | null> {
  const used = new Set((await db.prepare('SELECT num FROM testers WHERE num IS NOT NULL').all<{ num: number }>()).results.map((r) => r.num));
  if (used.size >= MAX_TESTERS) return null;
  const start = Math.floor(rand() * MAX_TESTERS);
  for (let k = 0; k < MAX_TESTERS; k++) {
    const n = ((start + k) % MAX_TESTERS) + 1;
    if (!used.has(n)) return n;
  }
  return null;
}

const ready = new WeakMap<object, Promise<void>>();

/** Applica le migrazioni mancanti e inserisce la versione 1 delle condizioni; una sola volta per istanza del Worker. */
export function ensureSchema(db: D1Database, now: number): Promise<void> {
  let p = ready.get(db);
  if (!p) {
    p = apply(db, now).catch((e) => {
      ready.delete(db); // si riprova alla richiesta dopo
      throw e;
    });
    ready.set(db, p);
  }
  return p;
}

async function apply(db: D1Database, now: number): Promise<void> {
  await db.prepare('CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)').run();
  const done = new Set((await db.prepare('SELECT id FROM _migrations').all<{ id: string }>()).results.map((r) => r.id));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    await db.batch([...m.statements.map((s) => db.prepare(s)), db.prepare('INSERT INTO _migrations (id, applied_at) VALUES (?, ?)').bind(m.id, now)]);
  }
  await db.prepare('INSERT OR IGNORE INTO terms (version, text, created_at) VALUES (1, ?, ?)').bind(DEFAULT_TERMS, now).run();
  // tester iscritti prima del numero casuale: ne ricevono uno
  for (const r of (await db.prepare('SELECT id FROM testers WHERE num IS NULL ORDER BY id').all<{ id: number }>()).results) {
    const n = await pickNumber(db, cryptoRand);
    if (n !== null) await db.prepare('UPDATE testers SET num = ? WHERE id = ?').bind(n, r.id).run();
  }
}

export async function one<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T | null> {
  return (await db.prepare(sql).bind(...params).first<T>()) ?? null;
}
export async function many<T>(db: D1Database, sql: string, ...params: unknown[]): Promise<T[]> {
  return (await db.prepare(sql).bind(...params).all<T>()).results;
}
/** Esegue e restituisce quante righe sono cambiate. */
export async function run(db: D1Database, sql: string, ...params: unknown[]): Promise<number> {
  return (await db.prepare(sql).bind(...params).run()).meta.changes ?? 0;
}

export async function latestTerms(db: D1Database): Promise<{ version: number; text: string; created_at: number }> {
  return (await one<{ version: number; text: string; created_at: number }>(db, 'SELECT version, text, created_at FROM terms ORDER BY version DESC LIMIT 1'))!;
}

/** Ultima versione delle condizioni accettata dal tester (0 se nessuna). */
export async function acceptedVersion(db: D1Database, testerId: number): Promise<number> {
  return (await one<{ v: number | null }>(db, 'SELECT MAX(version) AS v FROM acceptances WHERE tester_id = ?', testerId))?.v ?? 0;
}
