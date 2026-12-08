/**
 * Area admin, fase 2: sessioni di gioco e archivio delle partite.
 *   GET  /sessions            elenco, con il numero di partite
 *   POST /sessions            nuova sessione            POST /sessions/:id   modifica (anche attivare o spegnere)
 *   GET  /games?session=ID    partite archiviate (le più recenti prima)
 *   GET  /games/:id           una partita con tutte le mosse e i tempi di riflessione
 */
import { cleanConfig } from '../../src/online/match';
import type { MatchConfig } from '../../src/online/protocol';
import { many, one, run, testerCode } from './db';
import type { PtEnv } from './env';
import { fail, json } from './http';
import { isOpen, sessionRules, type SessionRow } from './play';
import { cleanName, readJson } from './validate';

const sessionOut = (s: SessionRow & { games?: number }, now: number) => ({
  id: s.id,
  name: s.name,
  note: s.note,
  rules: sessionRules(s),
  startsAt: s.starts_at,
  endsAt: s.ends_at,
  active: s.active === 1,
  open: isOpen(s, now),
  surveyEvery: s.survey_every,
  quitPenalty: s.quit_penalty === 1,
  games: s.games ?? 0,
  createdAt: s.created_at,
  updatedAt: s.updated_at,
});

const dateOrNull = (v: unknown): number | null | undefined => {
  if (v === null || v === '') return null;
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return Math.round(v);
  return undefined; // non valido
};

/** Campi della sessione dal corpo della richiesta, o il motivo per cui non vanno. */
function readSession(b: Record<string, unknown>): { ok: true; v: Omit<SessionRow, 'id' | 'created_at' | 'updated_at'> } | { ok: false; message: string } {
  const name = cleanName(b.name, 80);
  if (!name) return { ok: false, message: 'Serve un nome (fino a 80 caratteri).' };
  const note = typeof b.note === 'string' ? b.note.slice(0, 2000) : '';
  const rules: MatchConfig = cleanConfig((b.rules ?? null) as Partial<MatchConfig> | null);
  const starts = dateOrNull(b.startsAt ?? null);
  const ends = dateOrNull(b.endsAt ?? null);
  if (starts === undefined || ends === undefined) return { ok: false, message: 'Date non valide.' };
  if (starts !== null && ends !== null && ends <= starts) return { ok: false, message: 'La fine deve venire dopo l\'inizio.' };
  const n = Number(b.surveyEvery ?? 0);
  if (!Number.isInteger(n) || n < 0 || n > 100) return { ok: false, message: 'N del questionario: da 0 a 100.' };
  return { ok: true, v: { name, note, rules: JSON.stringify(rules), starts_at: starts, ends_at: ends, active: b.active ? 1 : 0, survey_every: n, quit_penalty: b.quitPenalty === false ? 0 : 1 } };
}

interface GameRow {
  id: number;
  key: string;
  session_id: number | null;
  room: string;
  game: number;
  origin: string;
  tester0: number | null;
  tester1: number | null;
  config: string;
  starter: number;
  moves: string;
  by: string;
  at: string;
  started_at: number;
  ended_at: number;
  reason: string;
  winner: number;
  quitter: number | null;
  void: number;
  opponent: string;
  bot: number | null;
  bot_label: string | null;
  bot_params: string | null;
  app_version: string | null;
  abandoned: number;
  /** Numeri dei tester ai due posti (dalla tabella dei tester). */
  num0: number | null;
  num1: number | null;
}

const code = (num: number | null) => (num === null ? null : testerCode(num));
/** Le partite con i numeri dei tester (il codice visibile è il numero, non l'id). */
const GAMES = 'SELECT g.*, t0.num AS num0, t1.num AS num1 FROM pt_games g LEFT JOIN testers t0 ON t0.id = g.tester0 LEFT JOIN testers t1 ON t1.id = g.tester1';

function gameOut(g: GameRow, full: boolean) {
  const moves = JSON.parse(g.moves) as unknown[];
  const at = JSON.parse(g.at) as number[];
  const base = {
    id: g.id,
    session: g.session_id,
    room: g.room,
    game: g.game,
    origin: g.origin,
    testers: [code(g.num0), code(g.num1)],
    config: JSON.parse(g.config) as MatchConfig,
    starter: g.starter,
    moveCount: moves.length,
    startedAt: g.started_at,
    endedAt: g.ended_at,
    reason: g.reason,
    winner: g.winner,
    quitter: g.quitter,
    void: g.void === 1,
    opponent: g.opponent,
    bot: g.bot,
    botLabel: g.bot_label,
    botParams: g.bot_params ? (JSON.parse(g.bot_params) as Record<string, number>) : null,
    appVersion: g.app_version,
    abandoned: g.abandoned === 1,
  };
  if (!full) return base;
  // tempo di riflessione di ogni mossa: dalla mossa prima (o dall'inizio della partita) a questa
  const think = at.map((t, i) => Math.max(0, t - (i === 0 ? g.started_at : at[i - 1])));
  return { ...base, moves, by: JSON.parse(g.by) as number[], at, think };
}

export async function sessionAdminApi(request: Request, env: PtEnv, now: number, path: string): Promise<Response | null> {
  const method = request.method;
  if (path === '/sessions' && method === 'GET') {
    const rows = await many<SessionRow & { games: number }>(env.DB, 'SELECT s.*, (SELECT COUNT(*) FROM pt_games g WHERE g.session_id = s.id) AS games FROM pt_sessions s ORDER BY s.id DESC');
    return json({ sessions: rows.map((s) => sessionOut(s, now)) });
  }
  const sm = path.match(/^\/sessions(?:\/(\d+))?$/);
  if (sm && method === 'POST') {
    const b = await readJson(request);
    if (!b) return fail(400, 'dati_non_validi');
    const r = readSession(b);
    if (!r.ok) return fail(400, 'dati_non_validi', r.message);
    const v = r.v;
    if (!sm[1]) {
      await run(
        env.DB,
        'INSERT INTO pt_sessions (name, note, rules, starts_at, ends_at, active, survey_every, quit_penalty, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        v.name, v.note, v.rules, v.starts_at, v.ends_at, v.active, v.survey_every, v.quit_penalty, now, now,
      );
      const id = (await one<{ id: number }>(env.DB, 'SELECT MAX(id) AS id FROM pt_sessions'))!.id;
      return json({ ok: true, id });
    }
    const id = Number(sm[1]);
    const changed = await run(
      env.DB,
      'UPDATE pt_sessions SET name = ?, note = ?, rules = ?, starts_at = ?, ends_at = ?, active = ?, survey_every = ?, quit_penalty = ?, updated_at = ? WHERE id = ?',
      v.name, v.note, v.rules, v.starts_at, v.ends_at, v.active, v.survey_every, v.quit_penalty, now, id,
    );
    return changed ? json({ ok: true, id }) : fail(404, 'non_trovato', 'Sessione non trovata.');
  }

  if (path === '/games' && method === 'GET') {
    const s = new URL(request.url).searchParams.get('session');
    // session=0: le partite con le regole ufficiali (senza sessione)
    const rows = s === '0'
      ? await many<GameRow>(env.DB, `${GAMES} WHERE g.session_id IS NULL ORDER BY g.ended_at DESC, g.id DESC LIMIT 500`)
      : s
      ? await many<GameRow>(env.DB, `${GAMES} WHERE g.session_id = ? ORDER BY g.ended_at DESC, g.id DESC LIMIT 500`, Number(s))
      : await many<GameRow>(env.DB, `${GAMES} ORDER BY g.ended_at DESC, g.id DESC LIMIT 500`);
    return json({ games: rows.map((g) => gameOut(g, false)) });
  }
  const gm = path.match(/^\/games\/(\d+)$/);
  if (gm && method === 'GET') {
    const g = await one<GameRow>(env.DB, `${GAMES} WHERE g.id = ?`, Number(gm[1]));
    return g ? json({ game: gameOut(g, true) }) : fail(404, 'non_trovato', 'Partita non trovata.');
  }
  return null;
}
