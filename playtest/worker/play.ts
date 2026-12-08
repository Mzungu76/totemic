/**
 * Fase 2 del playtest: sessioni di gioco e partite fra tester.
 *   GET  /api/pt/play          sessioni in cui si può giocare adesso, con le regole (solo tester entrati)
 *   POST /api/rooms            stanza privata con le regole di una sessione, o senza sessione con le regole ufficiali → { room }
 *   GET  /api/rooms/:code/ws   WebSocket verso la stanza
 *   GET  /api/queue/ws[?session] coda della sessione, o senza sessione la coda con le regole ufficiali (per teste e modalità)
 *   GET  /api/stats            quanti tester sono collegati
 *   POST /api/pt/games         partita giocata nell'app (spiriti o stesso telefono): games.ts
 *   POST /api/pt/report        «Segnala» durante la partita: surveys.ts
 *   /api/pt/survey             questionario dovuto, bozza, invio: surveys.ts (con un questionario dovuto niente coda né stanze)
 * Le stanze e la coda sono i Durable Object dell'app (worker/match-do.ts, worker/lobby-do.ts) con i ganci del playtest (rooms.ts):
 * il Worker dice chi si collega (intestazioni `x-pt-*`, che il client non può impostare: il Worker le riscrive sempre).
 * Qui solo codice che gira anche nei test (niente `cloudflare:workers`).
 */
import { cleanConfig, officialConfig } from '../../src/online/match';
import { ROOM_CODE_RE, type EndInfo, type MatchConfig, type MoveRec } from '../../src/online/protocol';
import { QUIT_WINDOW, queueDelayMs } from '../../src/online/players';
import { newCode } from '../../worker/util';
import { acceptedVersion, latestTerms, many, one, run, testerCode, type TesterRow } from './db';
import type { PtEnv } from './env';
import { fail, json } from './http';
import { getSession } from './session';
import { readJson, sameOrigin } from './validate';
import { MAX_GAME_BODY, saveLocalGame } from './games';
import { dueSurvey, reportApi, surveyApi } from './surveys';

export interface SessionRow {
  id: number;
  name: string;
  note: string;
  rules: string;
  starts_at: number | null;
  ends_at: number | null;
  active: number;
  survey_every: number;
  quit_penalty: number;
  created_at: number;
  updated_at: number;
}

/** Intestazioni che il Worker passa ai Durable Object (mai prese dal client). */
export const H_TESTER = 'x-pt-tester';
export const H_SESSION = 'x-pt-session';
export const H_CONFIG = 'x-pt-config';
export const H_PENALTY = 'x-pt-penalty';

export const sessionRules = (s: Pick<SessionRow, 'rules'>): MatchConfig => {
  try {
    return cleanConfig(JSON.parse(s.rules) as Partial<MatchConfig>);
  } catch {
    return cleanConfig(null);
  }
};

/** Una sessione è aperta se è attiva e, se ci sono le date, siamo fra inizio e fine. */
export const isOpen = (s: SessionRow, now: number): boolean => s.active === 1 && (s.starts_at === null || s.starts_at <= now) && (s.ends_at === null || now < s.ends_at);

export async function openSessions(db: D1Database, now: number): Promise<SessionRow[]> {
  return (await many<SessionRow>(db, 'SELECT * FROM pt_sessions WHERE active = 1 ORDER BY id')).filter((s) => isOpen(s, now));
}

async function openSession(db: D1Database, id: unknown, now: number): Promise<SessionRow | null> {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return null;
  const s = await one<SessionRow>(db, 'SELECT * FROM pt_sessions WHERE id = ?', n);
  return s && isOpen(s, now) ? s : null;
}

/** Senza sessione (`session` assente, null o 0) si gioca con le regole ufficiali. */
const noSession = (v: unknown): boolean => v === undefined || v === null || v === '' || v === 0 || v === '0';

/** Chiave della coda: per sessione, oppure (regole ufficiali) per teste e modalità, come nell'app. */
export const queueKey = (session: number, config: MatchConfig): string => (session > 0 ? `s${session}` : `ufficiali-${config.height}-${config.mode}`);

/** Chi gioca: sessione completa, tester approvato e ultime condizioni accettate (come per entrare in /gioca/). */
async function player(env: PtEnv, request: Request, now: number): Promise<TesterRow | Response> {
  const s = await getSession(env.DB, request, now);
  if (!s || s.kind !== 'full') return fail(401, 'non_autenticato', 'Entra dal tuo link personale.');
  if (s.tester.status !== 'approved') return fail(403, 'non_approvato', 'Il tuo accesso al playtest non è attivo.');
  if ((await acceptedVersion(env.DB, s.tester.id)) < (await latestTerms(env.DB)).version) return fail(403, 'condizioni', 'Accetta le condizioni aggiornate dal portale.');
  return s.tester;
}

/** Richiesta verso un Durable Object con le intestazioni del playtest al posto di quelle (eventuali) del client. */
function forward(request: Request, url: string, extra: Record<string, string>): Request {
  const h = new Headers(request.headers);
  for (const k of [...h.keys()]) if (k.startsWith('x-pt-')) h.delete(k);
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Request(url, { method: request.method, headers: h });
}

export const PLAY_PATHS = /^\/api\/(rooms(\/[A-Za-z0-9]{5}\/ws)?|queue\/ws|stats|pt\/play|pt\/games|pt\/survey|pt\/report)$/;

export async function playApi(request: Request, env: PtEnv, now: number, path: string): Promise<Response> {
  const p = await player(env, request, now);
  if (p instanceof Response) return p;
  const me = String(p.id);

  if (path === '/api/pt/play' && request.method === 'GET') {
    const sessions = (await openSessions(env.DB, now)).map((s) => ({ id: s.id, name: s.name, note: s.note, rules: sessionRules(s), endsAt: s.ends_at }));
    return json({ code: testerCode(p.num), sessions });
  }

  if (path === '/api/pt/games' && request.method === 'POST') {
    if (!sameOrigin(request)) return fail(403, 'origine', 'Richiesta da un altro sito.');
    return saveLocalGame(env.DB, p.id, await readJson(request, MAX_GAME_BODY), now);
  }

  if (path === '/api/pt/report' && request.method === 'POST') {
    if (!sameOrigin(request)) return fail(403, 'origine', 'Richiesta da un altro sito.');
    return reportApi(request, env.DB, p.id, now);
  }

  if (path === '/api/pt/survey') {
    if (request.method !== 'GET' && !sameOrigin(request)) return fail(403, 'origine', 'Richiesta da un altro sito.');
    return surveyApi(request, env.DB, p.id, now);
  }

  // questionario dovuto: prima si compila, poi si gioca (le partite dell'app, già giocate, si mandano lo stesso)
  const blocked = async () => ((await dueSurvey(env.DB, p.id, now)) ? fail(409, 'questionario', 'Prima di giocare ancora compila il questionario.') : null);

  if (path === '/api/rooms' && request.method === 'POST') {
    const no = await blocked();
    if (no) return no;
    const b = await readJson(request);
    let config: MatchConfig;
    let session: number | null = null;
    if (noSession(b?.session)) config = officialConfig(b?.config as Partial<MatchConfig> | null | undefined);
    else {
      const s = await openSession(env.DB, b?.session, now);
      if (!s) return fail(409, 'sessione_chiusa', 'Questa sessione non è aperta.');
      config = sessionRules(s);
      session = s.id;
    }
    for (let i = 0; i < 5; i++) {
      const room = newCode();
      const res = await env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(
        new Request(`https://room/${room}/create`, { method: 'POST', body: JSON.stringify({ room, config, session, origin: 'room' }) }),
      );
      if (res.ok) return json({ room });
      if (res.status !== 409) break;
    }
    return fail(500, 'stanza', 'Impossibile creare la stanza.');
  }

  const ws = path.match(/^\/api\/rooms\/([A-Za-z0-9]{5})\/ws$/);
  if (ws) {
    const code = ws[1].toUpperCase();
    if (!ROOM_CODE_RE.test(code)) return fail(400, 'codice', 'Codice non valido.');
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(forward(request, `https://room/${code}/ws`, { [H_TESTER]: me }));
  }

  if (path === '/api/queue/ws') {
    const no = await blocked();
    if (no) return no;
    const sid = new URL(request.url).searchParams.get('session');
    // regole ufficiali: le sceglie il client nel messaggio `join` e la coda le passa da `officialConfig`; attesa per chi abbandona come nell'app
    if (noSession(sid)) return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(forward(request, 'https://lobby/ws', { [H_TESTER]: me, [H_PENALTY]: '1' }));
    const s = await openSession(env.DB, sid, now);
    if (!s) return fail(409, 'sessione_chiusa', 'Questa sessione non è aperta.');
    return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(
      forward(request, 'https://lobby/ws', { [H_TESTER]: me, [H_SESSION]: String(s.id), [H_CONFIG]: JSON.stringify(sessionRules(s)), [H_PENALTY]: s.quit_penalty ? '1' : '0' }),
    );
  }

  if (path === '/api/stats') return env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(new Request('https://lobby/stats'));
  return fail(404, 'non_trovato');
}

/** Attesa in più in coda per chi abbandona spesso: stesse soglie dell'app, sulle ultime partite del playtest. */
export async function quitDelayMs(db: D1Database, testerId: number): Promise<number> {
  const rows = await many<{ q: number }>(
    db,
    `SELECT CASE WHEN (tester0 = ?1 AND quitter = 0) OR (tester1 = ?1 AND quitter = 1) THEN 1 ELSE 0 END AS q
     FROM pt_games WHERE tester0 = ?1 OR tester1 = ?1 ORDER BY ended_at DESC, id DESC LIMIT ?2`,
    testerId,
    QUIT_WINDOW,
  );
  return queueDelayMs(rows.reduce((n, r) => n + r.q, 0));
}

export interface GameRecord {
  key: string;
  session: number | null;
  room: string;
  game: number;
  origin: 'queue' | 'room';
  testers: [number | null, number | null];
  config: MatchConfig;
  starter: 0 | 1;
  moves: MoveRec[];
  by: (0 | 1)[];
  at: number[];
  startedAt: number;
  endedAt: number;
  end: EndInfo;
  winner: -1 | 0 | 1;
}

/** Scrive una partita finita; la chiave unica la fa scrivere una volta sola anche se la stanza riprova. */
export async function recordGame(db: D1Database, g: GameRecord): Promise<boolean> {
  return (
    (await run(
      db,
      `INSERT OR IGNORE INTO pt_games (key, session_id, room, game, origin, tester0, tester1, config, starter, moves, by, at, started_at, ended_at, reason, winner, quitter, void)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      g.key,
      g.session,
      g.room,
      g.game,
      g.origin,
      g.testers[0],
      g.testers[1],
      JSON.stringify(g.config),
      g.starter,
      JSON.stringify(g.moves),
      JSON.stringify(g.by),
      JSON.stringify(g.at),
      g.startedAt,
      g.endedAt,
      g.end.reason,
      g.winner,
      g.end.quitter ?? null,
      g.end.void ? 1 : 0,
    )) > 0
  );
}
