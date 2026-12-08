/**
 * Fase 3: le partite giocate nell'app dei tester (contro gli spiriti o in due sullo stesso telefono).
 *   POST /api/pt/games  corpo `LocalGame` → { ok, id }
 * L'app le manda a fine partita (o dopo, dalla sua coda: possono arrivare più volte, `clientId` le fa scrivere una volta sola).
 * Il server non si fida del risultato: rigioca le mosse con il motore, controlla che ognuna sia legale e calcola chi ha vinto.
 * Le regole: senza sessione solo le ufficiali; con una sessione quelle della sessione (che può essersi chiusa nel frattempo).
 * L'orologio delle regole non conta (contro gli spiriti non c'è); quello dell'allenamento sì: `flagged` = chi ha finito il tempo.
 */
import { cleanConfig, officialConfig, startState } from '../../src/online/match';
import type { MatchConfig, MoveRec } from '../../src/online/protocol';
import type { LocalGame } from '../../src/playtest/localGame';
import { applySleepMove, sleepMoves } from '../../src/domain/interlock/sleep';
import { isPassMove } from '../../src/domain/interlock/model';
import { one, run } from './db';
import { fail, json } from './http';
import { sessionRules, type SessionRow } from './play';

export type { LocalGame };

/** Corpo massimo: una partita lunga sta comodamente sotto (le mosse sono poche decine di byte). */
export const MAX_GAME_BODY = 200_000;
const MAX_MOVES = 3000;

/** Contesto di un questionario o di una statistica: regole (sessione o ufficiali) e avversario (con lo spirito, se c'è). */
export const contextOf = (g: { session: number | null; opponent: string; bot: number | null }): string =>
  `${g.session ? `s${g.session}` : 'ufficiali'}:${g.opponent}${g.bot !== null && g.bot !== undefined ? `:${g.bot}` : ''}`;

const int = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.length >= 1 && v.length <= max;
/** Le regole di gioco (l'orologio no: contro gli spiriti non c'è). */
const gameRules = (c: MatchConfig): string => JSON.stringify([c.height, c.mode, c.magie ?? null, c.volo ?? null]);

type Checked = { ok: true; g: LocalGame; by: (0 | 1)[]; winner: -1 | 0 | 1; over: boolean } | { ok: false; why: string };

/** Forma del corpo e rigioco delle mosse (le regole della sessione le controlla `saveLocalGame`). */
export function checkLocalGame(b: Record<string, unknown> | null, now: number): Checked {
  const no = (why: string): Checked => ({ ok: false, why });
  if (!b) return no('corpo');
  if (typeof b.clientId !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(b.clientId)) return no('clientId');
  if (b.opponent !== 'spirito' && b.opponent !== 'locale') return no('opponent');
  const spirit = b.opponent === 'spirito';
  if (spirit ? !int(b.bot, 0, 3) : b.bot !== undefined && b.bot !== null) return no('bot');
  if (b.botLabel !== undefined && b.botLabel !== null && !str(b.botLabel, 60)) return no('botLabel');
  let botParams: Record<string, number> | undefined;
  if (b.botParams !== undefined && b.botParams !== null) {
    const p = b.botParams as Record<string, unknown>;
    if (typeof p !== 'object' || Array.isArray(p) || Object.keys(p).length > 20) return no('botParams');
    for (const [k, v] of Object.entries(p)) if (k.length > 40 || typeof v !== 'number' || !Number.isFinite(v)) return no('botParams');
    botParams = p as Record<string, number>;
  }
  if (!str(b.appVersion, 40)) return no('appVersion');
  if (b.session !== null && b.session !== undefined && !int(b.session, 1, 1e9)) return no('session');
  const raw = b.config as Partial<MatchConfig> | null;
  if (!raw || typeof raw !== 'object') return no('config');
  const config = cleanConfig(raw);
  // regole che la pulizia cambierebbe (teste fuori misura, opzioni non valide): la partita non è di queste regole
  if (raw.height !== config.height || raw.mode !== config.mode || (raw.magie ?? config.magie) !== config.magie || (raw.volo ?? config.volo) !== config.volo) return no('config');
  if (b.starter !== 0 && b.starter !== 1) return no('starter');
  if (!Array.isArray(b.moves) || b.moves.length > MAX_MOVES) return no('moves');
  if (!Array.isArray(b.at) || b.at.length !== b.moves.length || !b.at.every((t) => typeof t === 'number' && Number.isFinite(t))) return no('at');
  if (!int(b.startedAt, 0, now + 300_000) || !int(b.endedAt, b.startedAt as number, now + 300_000)) return no('tempi');
  if (typeof b.abandoned !== 'boolean') return no('abandoned');
  const flagged = b.flagged === undefined || b.flagged === null ? undefined : b.flagged;
  if (flagged !== undefined && flagged !== 0 && flagged !== 1) return no('flagged');
  if (flagged !== undefined && b.abandoned) return no('flagged');

  const moves: MoveRec[] = [];
  const by: (0 | 1)[] = [];
  let s = startState({ starter: b.starter, blocks: config.height, target: config.mode === 'scintilla' ? 1 : 2, magie: config.magie, volo: config.volo });
  for (const m of b.moves as unknown[]) {
    const x = m as Partial<MoveRec> | null;
    if (!x || !int(x.pos, -100, 100) || !int(x.steps, -100, 100) || (x.to !== undefined && !int(x.to, -100, 100))) return no('mossa');
    if (s.over) return no('dopo la fine');
    const mv: MoveRec = { pos: x.pos, steps: x.steps, ...(x.to !== undefined ? { to: x.to } : {}) };
    // il «passo» (tempo del turno scaduto) esiste nel gioco locale; ogni altra mossa deve essere fra quelle legali
    if (!isPassMove(mv) && !sleepMoves(s).some((l) => l.pos === mv.pos && l.steps === mv.steps && (l.to ?? undefined) === mv.to)) return no('mossa illegale');
    by.push(s.current as 0 | 1);
    try {
      s = applySleepMove(s, mv);
    } catch {
      return no('mossa illegale');
    }
    moves.push(mv);
  }
  // finita sul totem, oppure (a partita aperta) abbandonata o persa per tempo
  if (s.over ? b.abandoned || flagged !== undefined : !b.abandoned && flagged === undefined) return no(s.over ? 'finita e anche lasciata' : 'non finita');
  return {
    ok: true,
    over: s.over,
    winner: s.over ? (s.winner as 0 | 1) : flagged !== undefined ? (flagged === 0 ? 1 : 0) : -1,
    by,
    g: {
      clientId: b.clientId,
      opponent: b.opponent,
      ...(spirit ? { bot: b.bot as 0 | 1 | 2 | 3 } : {}),
      ...(typeof b.botLabel === 'string' ? { botLabel: b.botLabel } : {}),
      ...(botParams ? { botParams } : {}),
      appVersion: b.appVersion,
      session: (b.session as number | null | undefined) ?? null,
      config,
      starter: b.starter,
      moves,
      at: b.at as number[],
      startedAt: b.startedAt,
      endedAt: b.endedAt,
      abandoned: b.abandoned,
      ...(flagged !== undefined ? { flagged } : {}),
    },
  };
}

export async function saveLocalGame(db: D1Database, tester: number, b: Record<string, unknown> | null, now: number): Promise<Response> {
  const c = checkLocalGame(b, now);
  const bad = (why: string) => fail(400, 'partita_non_valida', `Partita non valida (${why}).`);
  if (!c.ok) return bad(c.why);
  const { g } = c;
  if (g.session === null) {
    if (gameRules(g.config) !== gameRules(officialConfig(g.config))) return bad('regole');
  } else {
    const s = await one<SessionRow>(db, 'SELECT * FROM pt_sessions WHERE id = ?', g.session);
    if (!s) return bad('sessione');
    if (gameRules(g.config) !== gameRules(sessionRules(s))) return bad('regole');
  }
  await run(
    db,
    `INSERT OR IGNORE INTO pt_games (key, session_id, room, game, origin, tester0, tester1, config, starter, moves, by, at, started_at, ended_at, reason, winner, quitter, void,
       opponent, bot, bot_label, bot_params, app_version, client_id, abandoned)
     VALUES (?, ?, '', 1, 'app', ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?, ?, ?, ?)`,
    `c-${g.clientId}`,
    g.session,
    tester,
    JSON.stringify(g.config),
    g.starter,
    JSON.stringify(g.moves),
    JSON.stringify(c.by),
    JSON.stringify(g.at),
    g.startedAt,
    g.endedAt,
    g.abandoned ? 'abandon' : g.flagged !== undefined ? 'timeout' : 'makoka',
    c.winner,
    g.opponent,
    g.bot ?? null,
    g.botLabel ?? null,
    g.botParams ? JSON.stringify(g.botParams) : null,
    g.appVersion,
    g.clientId,
    g.abandoned ? 1 : 0,
  );
  const row = await one<{ id: number }>(db, 'SELECT id FROM pt_games WHERE client_id = ?', g.clientId);
  return json({ ok: true, id: row?.id ?? null });
}
