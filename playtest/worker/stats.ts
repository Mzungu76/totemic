/**
 * Fase 3: statistiche descrittive per l'admin ed export CSV. Solo per capire: niente voti totali, niente test statistici.
 *   GET /api/pt/admin/stats?block=ufficiali|s<id>  → { blocks, block, subs }
 *   GET /api/pt/admin/export/{partite,mosse,risposte,segnalazioni,citazioni,note}.csv  GET /api/pt/admin/notes
 * Un blocco sono le regole (le ufficiali, o una sessione); dentro, un sottoblocco per tipo di avversario: `tester`, `spirito:<n>`, `locale`.
 * Le condizioni non si mescolano. N.V. e risposte mancanti restano fuori dalla mediana, che è quella di una scala ordinale.
 */
import { startState } from '../../src/online/match';
import type { MatchConfig, MoveRec } from '../../src/online/protocol';
import { applySleepMove } from '../../src/domain/interlock/sleep';
import { SURVEYS, NV, REPORT_KINDS, VETERAN_CONTEXT, type Answer, type SurveyId } from '../../src/playtest/surveys';
import { COMPLETED_GAMES_SQL, CREDIT_MIN_GAMES, VETERAN_DONE_SQL } from './credit';
import { many, testerCode } from './db';
import { fail, json, secure } from './http';
import { NOTE_KINDS, type NoteRow } from './notes';
import { csvCell } from './validate';

/** I quattro spiriti, come nell'app (`BOT_CHARS`), per i nomi dei sottoblocchi. */
const SPIRITS = ['Lepre Veloce', 'Fiume Calmo', 'Falco Notturno', 'Luna Grigia'];

interface GameRow {
  id: number;
  key: string;
  session_id: number | null;
  tester0: number | null;
  tester1: number | null;
  num0: number | null;
  num1: number | null;
  config: string;
  starter: number;
  moves: string;
  by: string;
  at: string;
  started_at: number;
  ended_at: number;
  reason: string;
  winner: number;
  void: number;
  opponent: string | null;
  bot: number | null;
  bot_params: string | null;
  app_version: string | null;
  abandoned: number | null;
}
interface AnswerRow {
  tester_id: number;
  num: number;
  survey: string;
  version: number;
  context: string;
  games_done: number;
  status: string;
  answers: string;
  updated_at: number;
}
interface ReportRow {
  tester_id: number;
  num: number;
  game: string | null;
  move: number | null;
  context: string | null;
  kind: string;
  text: string;
  created_at: number;
}

export interface Spread {
  median: number | null;
  min: number | null;
  max: number | null;
}
const blockOf = (g: Pick<GameRow, 'session_id'>) => (g.session_id ? `s${g.session_id}` : 'ufficiali');
const subOf = (g: Pick<GameRow, 'opponent' | 'bot'>) => (g.opponent === 'spirito' ? `spirito:${g.bot ?? 0}` : (g.opponent ?? 'tester'));
const subLabel = (k: string) =>
  k === 'veterani' ? 'Dopo trenta partite (tutti i contesti)' : k === 'tester' ? 'Contro un tester' : k === 'locale' ? 'In due sullo stesso telefono' : `Contro ${SPIRITS[Number(k.split(':')[1])] ?? 'uno spirito'}`;
const subOrder = (k: string) => (k === 'tester' ? 0 : k === 'veterani' ? 8 : k === 'locale' ? 9 : 1 + Number(k.split(':')[1]));
/** Contesto (`ufficiali:tester`, `s3:spirito:2`) → blocco e sottoblocco. */
const splitContext = (c: string): [string, string] => {
  if (c === VETERAN_CONTEXT) return ['ufficiali', 'veterani']; // il questionario dopo la 30ª non ha regole né avversario
  const i = c.indexOf(':');
  return i < 0 ? [c, 'tester'] : [c.slice(0, i), c.slice(i + 1)];
};

const round1 = (x: number) => Math.round(x * 10) / 10;
/** Mediana di numeri (durate, mosse, tempi): con un numero pari di valori, la media dei due centrali. */
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b);
  const h = v.length >> 1;
  return round1(v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2);
}
const spread = (xs: number[]): Spread => ({ median: median(xs), min: xs.length ? Math.min(...xs) : null, max: xs.length ? Math.max(...xs) : null });
/** Mediana di una scala ordinale 1–5: non si fa la media fra due valori diversi, si scrive l'intervallo («2–4»). */
export function ordinalMedian(xs: number[]): string | null {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b);
  const h = v.length >> 1;
  if (v.length % 2) return String(v[h]);
  return v[h - 1] === v[h] ? String(v[h]) : `${v[h - 1]}–${v[h]}`;
}

const parse = <T>(s: string | null, d: T): T => {
  try {
    return s ? (JSON.parse(s) as T) : d;
  } catch {
    return d;
  }
};
const isMagia = (m: MoveRec) => m.steps <= 0 && m.steps >= -3;
const isVolo = (m: MoveRec) => m.steps === -4;
const isBalzo = (m: MoveRec) => m.steps === -6;
const moveKind = (m: MoveRec) => (m.steps > 0 ? 'rotazione' : isMagia(m) ? 'magia' : isVolo(m) ? 'volo' : isBalzo(m) ? 'balzo' : 'passo');

/** Lune giocate: si rigiocano le mosse (null se non si può, per esempio una partita con mosse non valide). */
function lunes(g: GameRow, c: MatchConfig, moves: MoveRec[]): number | null {
  try {
    let s = startState({ starter: g.starter as 0 | 1, blocks: c.height, target: c.mode === 'scintilla' ? 1 : 2, magie: c.magie, volo: c.volo, libera: c.libera });
    for (const m of moves) s = applySleepMove(s, m);
    const r = s.sleep?.rounds;
    return r ? r.pts[0] + r.pts[1] : null;
  } catch {
    return null;
  }
}

/** Tempi di riflessione (ms) di ogni mossa; contro uno spirito solo quelli del tester (il posto 0). */
function thinkTimes(g: GameRow, humanOnly: boolean): number[] {
  const at = parse<number[]>(g.at, []);
  const by = parse<number[]>(g.by, []);
  const out: number[] = [];
  at.forEach((t, i) => {
    const dt = t - (i === 0 ? g.started_at : at[i - 1]);
    if (dt >= 0 && (!humanOnly || by[i] === 0)) out.push(dt);
  });
  return out;
}

const completed = (g: GameRow) => !g.void && g.reason === 'makoka';
const starterWins = (gs: GameRow[]) => {
  const done = gs.filter(completed);
  return { wins: done.filter((g) => g.winner === g.starter).length, games: done.length };
};

function gameStats(all: GameRow[]) {
  const gs = all.filter((g) => !g.void);
  const done = gs.filter(completed);
  const testers = new Set<number>();
  for (const g of gs) for (const t of [g.tester0, g.tester1]) if (t) testers.add(t);
  const movesOf = (g: GameRow) => parse<MoveRec[]>(g.moves, []);
  const perGame = (f: (m: MoveRec) => boolean) => {
    const xs = done.map((g) => movesOf(g).filter(f).length);
    return { total: xs.reduce((a, b) => a + b, 0), median: median(xs) };
  };
  const think = gs.flatMap((g) => thinkTimes(g, g.opponent === 'spirito')).map((ms) => ms / 1000);
  const rules = new Map<string, { height: number; mode: string; rows: GameRow[] }>();
  for (const g of gs) {
    const c = parse<MatchConfig>(g.config, { height: 0, mode: 'lune' } as MatchConfig);
    const k = `${c.height}-${c.mode}`;
    if (!rules.has(k)) rules.set(k, { height: c.height, mode: c.mode, rows: [] });
    rules.get(k)!.rows.push(g);
  }
  return {
    games: gs.length,
    testers: testers.size,
    completed: done.length,
    moves: spread(done.map((g) => movesOf(g).length)),
    minutes: spread(done.map((g) => round1((g.ended_at - g.started_at) / 60_000))),
    lune: spread(done.map((g) => lunes(g, parse<MatchConfig>(g.config, { height: 4, mode: 'lune' } as MatchConfig), movesOf(g))).filter((x): x is number => x !== null)),
    starterWins: starterWins(gs),
    magie: perGame(isMagia),
    voli: perGame(isVolo),
    balzi: perGame(isBalzo),
    thinkSec: { median: median(think), n: think.length },
    abandoned: gs.filter((g) => g.reason === 'abandon' || g.reason === 'forfeit').length,
    timeouts: gs.filter((g) => g.reason === 'timeout').length,
    resigned: gs.filter((g) => g.reason === 'resign').length,
    voided: all.length - gs.length,
    byRules: [...rules.values()]
      .sort((a, b) => a.height - b.height || a.mode.localeCompare(b.mode))
      .map((r) => ({ height: r.height, mode: r.mode, games: r.rows.length, starterWins: starterWins(r.rows) })),
  };
}

function surveyStats(rows: AnswerRow[]) {
  const sent = rows.filter((r) => r.status === 'inviato');
  const groups = new Map<string, AnswerRow[]>();
  for (const r of sent) {
    const k = `${r.survey}@${r.version}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(r);
  }
  const open: { survey: string; item: string; code: string; context: string; gamesDone: number; answer: string }[] = [];
  const surveys = [...groups.values()].map((list) => {
    const { survey, version } = list[0];
    const def = SURVEYS[survey as SurveyId];
    const answers = list.map((r) => parse<Record<string, Answer>>(r.answers, {}));
    const items = (def?.items ?? []).map((it) => {
      const vals = answers.map((a) => a[it.id]);
      const given = (v: Answer | undefined) => v !== undefined && v !== null && v !== '';
      const missing = vals.filter((v) => !given(v)).length;
      if (it.kind === 'scale') {
        const nums = vals.filter((v): v is number => typeof v === 'number' && v >= 1 && v <= 5);
        const dist = [1, 2, 3, 4, 5].map((k) => nums.filter((v) => v === k).length);
        return { item: it.id, text: it.text, area: it.area, kind: it.kind, n: nums.length, dist, nv: vals.filter((v) => v === NV).length, missing, median: ordinalMedian(nums) };
      }
      if (it.kind === 'choice') {
        const options: Record<string, number> = {};
        for (const o of it.options ?? []) options[o] = vals.filter((v) => v === o).length;
        for (const k of Object.keys(options)) if (!options[k]) delete options[k];
        return { item: it.id, text: it.text, area: it.area, kind: it.kind, n: vals.filter(given).length, dist: [], nv: 0, missing, median: null, options };
      }
      list.forEach((r, i) => {
        const v = answers[i][it.id];
        if (typeof v === 'string' && v.trim()) open.push({ survey, item: it.id, code: testerCode(r.num), context: r.context, gamesDone: r.games_done, answer: v });
      });
      return { item: it.id, text: it.text, area: it.area, kind: it.kind, n: vals.filter(given).length, dist: [], nv: 0, missing, median: null };
    });
    return { survey, version, title: def?.title ?? survey, sent: list.length, items };
  });
  return { surveys, open };
}

function reportStats(rows: ReportRow[]) {
  return Object.keys(REPORT_KINDS)
    .map((kind) => {
      const list = rows.filter((r) => r.kind === kind);
      return { kind, label: REPORT_KINDS[kind as keyof typeof REPORT_KINDS], n: list.length, items: list.map((r) => ({ code: testerCode(r.num), text: r.text, move: r.move })) };
    })
    .filter((r) => r.n > 0);
}

const GAMES = 'SELECT g.*, t0.num AS num0, t1.num AS num1 FROM pt_games g LEFT JOIN testers t0 ON t0.id = g.tester0 LEFT JOIN testers t1 ON t1.id = g.tester1';
const ANSWERS = 'SELECT a.*, t.num FROM pt_answers a JOIN testers t ON t.id = a.tester_id';
const NOTES = "SELECT n.*, t.num FROM pt_notes n JOIN testers t ON t.id = n.tester_id WHERE t.status != 'deleted' ORDER BY n.id";
const REPORTS = 'SELECT r.*, t.num FROM pt_reports r JOIN testers t ON t.id = r.tester_id';

/** Le segnalazioni stanno nel blocco della loro partita, se registrata; altrimenti in quello del loro contesto. */
function reportPlace(r: ReportRow, byKey: Map<string, GameRow>): [string, string] {
  const g = r.game ? byKey.get(r.game) : undefined;
  if (g) return [blockOf(g), subOf(g)];
  const [b, s] = splitContext(r.context ?? 'ufficiali:tester');
  return [b === 'online' ? 'ufficiali' : b, s];
}

async function stats(db: D1Database, block: string) {
  const sessions = await many<{ id: number; name: string }>(db, 'SELECT id, name FROM pt_sessions ORDER BY id');
  const blocks = [{ key: 'ufficiali', label: 'Regole ufficiali' }, ...sessions.map((s) => ({ key: `s${s.id}`, label: s.name }))];
  if (!blocks.some((b) => b.key === block)) return null;
  const sid = block === 'ufficiali' ? null : Number(block.slice(1));
  const games = await many<GameRow>(db, `${GAMES} WHERE g.session_id IS ?1 ORDER BY g.id`, sid);
  const answers = (await many<AnswerRow>(db, `${ANSWERS} ORDER BY a.id`)).filter((a) => splitContext(a.context)[0] === block);
  const keys = new Map((await many<GameRow>(db, 'SELECT key, session_id, opponent, bot FROM pt_games')).map((g) => [g.key, g]));
  const reports = (await many<ReportRow>(db, `${REPORTS} ORDER BY r.id`)).filter((r) => reportPlace(r, keys)[0] === block);

  const subKeys = new Set<string>(['tester']);
  for (const g of games) subKeys.add(subOf(g));
  for (const a of answers) subKeys.add(splitContext(a.context)[1]);
  for (const r of reports) subKeys.add(reportPlace(r, keys)[1]);
  const subs = [...subKeys]
    .sort((a, b) => subOrder(a) - subOrder(b))
    .map((key) => ({
      key,
      label: subLabel(key),
      games: gameStats(games.filter((g) => subOf(g) === key)),
      ...surveyStats(answers.filter((a) => splitContext(a.context)[1] === key)),
      reports: reportStats(reports.filter((r) => reportPlace(r, keys)[1] === key)),
    }));
  return { blocks, block, subs };
}

// ───────────────────────────── CSV ─────────────────────────────

const iso = (t: number | null) => (t ? new Date(t).toISOString() : '');
const code = (n: number | null) => (n ? testerCode(n) : '');
function csvResponse(name: string, header: string[], rows: unknown[][]): Response {
  const lines = [header.join(';'), ...rows.map((r) => r.map(csvCell).join(';'))];
  return secure(
    new Response('﻿' + lines.join('\r\n') + '\r\n', {
      headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}.csv"` },
    }),
    { 'Cache-Control': 'no-store' },
  );
}

async function exportCsv(db: D1Database, name: string): Promise<Response | null> {
  if (name === 'partite' || name === 'mosse') {
    const games = await many<GameRow>(db, `${GAMES} ORDER BY g.id`);
    if (name === 'partite')
      return csvResponse(
        'partite',
        ['partita', 'blocco', 'avversario', 'spirito', 'tester0', 'tester1', 'teste', 'modalita', 'magie', 'volo', 'chi_inizia', 'vincitore', 'motivo', 'annullata', 'lasciata', 'mosse', 'inizio', 'fine', 'minuti', 'versione_app', 'parametri_spirito', 'libera'],
        games.map((g) => {
          const c = parse<Partial<MatchConfig>>(g.config, {});
          return [g.id, blockOf(g), g.opponent ?? 'tester', g.bot ?? '', code(g.num0), code(g.num1), c.height ?? '', c.mode ?? '', c.magie ?? '', c.volo ?? '', g.starter, g.winner, g.reason, g.void, g.abandoned ?? 0, parse<MoveRec[]>(g.moves, []).length, iso(g.started_at), iso(g.ended_at), round1((g.ended_at - g.started_at) / 60_000), g.app_version ?? '', g.bot_params ?? '', c.libera ? 1 : ''];
        }),
      );
    const rows: unknown[][] = [];
    for (const g of games) {
      const moves = parse<MoveRec[]>(g.moves, []);
      const by = parse<number[]>(g.by, []);
      const at = parse<number[]>(g.at, []);
      moves.forEach((m, i) => {
        const seat = by[i] ?? '';
        const who = seat === 0 ? code(g.num0) : seat === 1 ? (g.opponent === 'spirito' ? SPIRITS[g.bot ?? 0] ?? '' : code(g.num1)) : '';
        const t = at[i];
        const dt = typeof t === 'number' ? t - (i === 0 ? g.started_at : at[i - 1]) : '';
        rows.push([g.id, i + 1, seat, who, m.pos, m.steps, m.to ?? '', moveKind(m), typeof t === 'number' ? iso(t) : '', dt]);
      });
    }
    return csvResponse('mosse', ['partita', 'n', 'posto', 'tester', 'pos', 'steps', 'to', 'tipo', 'ora', 'riflessione_ms'], rows);
  }
  if (name === 'risposte') {
    const rows: unknown[][] = [];
    for (const a of await many<AnswerRow>(db, `${ANSWERS} ORDER BY a.id`)) {
      const ans = parse<Record<string, Answer>>(a.answers, {});
      const ids = Object.keys(ans);
      if (!ids.length) rows.push([code(a.num), a.survey, a.version, a.context, a.games_done, a.status, '', '', iso(a.updated_at)]);
      for (const id of ids) rows.push([code(a.num), a.survey, a.version, a.context, a.games_done, a.status, id, ans[id] ?? '', iso(a.updated_at)]);
    }
    return csvResponse('risposte', ['tester', 'questionario', 'versione', 'contesto', 'partite', 'stato', 'domanda', 'risposta', 'aggiornato'], rows);
  }
  if (name === 'segnalazioni') {
    const rows = (await many<ReportRow>(db, `${REPORTS} ORDER BY r.id`)).map((r) => [code(r.num), r.game ?? '', r.move ?? '', r.context ?? '', r.kind, r.text, iso(r.created_at)]);
    return csvResponse('segnalazioni', ['tester', 'partita', 'mossa', 'contesto', 'tipo', 'testo', 'creata'], rows);
  }
  if (name === 'note') {
    const rows = (await many<NoteRow & { num: number }>(db, NOTES)).map((n) => [code(n.num), n.kind, n.text, iso(n.created_at), n.updated_at !== n.created_at ? iso(n.updated_at) : '']);
    return csvResponse('note', ['tester', 'tipo', 'testo', 'creata', 'modificata'], rows);
  }
  if (name === 'citazioni') {
    // solo chi ha chiesto di essere citato; l'elenco da usare è quello degli idonei (partite ≥ soglia e questionario dopo la 30ª inviato)
    const rows = await many<{ num: number; credit_mode: string; credit_text: string; games: number; done: number }>(
      db,
      `SELECT t.num, t.credit_mode, t.credit_text, ${COMPLETED_GAMES_SQL.replaceAll('?1', 't.id')} AS games, ${VETERAN_DONE_SQL.replaceAll('?1', 't.id')} AS done FROM testers t WHERE t.status != 'deleted' AND t.credit_mode != 'no' ORDER BY t.num`,
    );
    return csvResponse('citazioni', ['tester', 'modo', 'testo', 'partite', 'soglia', 'questionario_30', 'idoneo'], rows.map((r) => [code(r.num), r.credit_mode, r.credit_text, r.games, CREDIT_MIN_GAMES, r.done ? 'sì' : 'no', r.games >= CREDIT_MIN_GAMES && r.done ? 'sì' : 'no']));
  }
  return null;
}

/** Le rotte di questo file (solo GET); null = non è una di queste. */
export async function statsAdminApi(db: D1Database, method: string, path: string, url: URL): Promise<Response | null> {
  if (method !== 'GET') return null;
  if (path === '/stats') {
    const out = await stats(db, url.searchParams.get('block') ?? 'ufficiali');
    return out ? json(out) : fail(400, 'blocco_non_valido');
  }
  if (path === '/notes') {
    const notes = await many<NoteRow & { num: number }>(db, NOTES);
    return json({ kinds: NOTE_KINDS, notes: notes.map((n) => ({ id: n.id, code: code(n.num), kind: n.kind, text: n.text, createdAt: n.created_at, updatedAt: n.updated_at })) });
  }
  const m = path.match(/^\/export\/([a-z]+)\.csv$/);
  if (m) return (await exportCsv(db, m[1])) ?? fail(404, 'non_trovato');
  return null;
}
