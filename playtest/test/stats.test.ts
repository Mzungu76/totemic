/** Fase 3: statistiche descrittive dell'admin ed export CSV. */
import { describe, expect, it } from 'vitest';
import { ordinalMedian } from '../worker/stats';
import { setup, SIGNUP, tokenOf } from './setup';

type S = ReturnType<typeof setup>;

async function tester(s: S, email: string) {
  const a = s.admin();
  await s.browser().call('/api/pt/signup', { body: { ...SIGNUP, email } });
  const list = (await (await a.get('/testers')).json()) as { testers: { id: number; email: string; code: string }[] };
  const t = list.testers.find((x) => x.email === email)!;
  const { link } = (await (await a.post(`/testers/${t.id}/approve`)).json()) as { link: string };
  expect((await s.browser().call('/api/pt/enter', { body: { token: tokenOf(link) } })).status).toBe(200);
  return t;
}

let n = 0;
const T0 = 1_800_000_000_000;
interface G {
  session?: number | null;
  t0: number;
  t1?: number | null;
  config?: string;
  starter?: 0 | 1;
  moves?: { pos: number; steps: number; to?: number }[];
  by?: number[];
  at?: number[];
  start?: number;
  end?: number;
  reason?: string;
  winner?: number;
  void?: 0 | 1;
  opponent?: string;
  bot?: number | null;
  abandoned?: 0 | 1;
}
async function game(s: S, g: G) {
  n++;
  const moves = g.moves ?? [];
  await s.env.DB.prepare(
    `INSERT INTO pt_games (key, session_id, room, game, origin, tester0, tester1, config, starter, moves, by, at, started_at, ended_at, reason, winner, void, opponent, bot, abandoned)
     VALUES (?, ?, 'R', ?, 'room', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      `K-${n}`,
      g.session ?? null,
      n,
      g.t0,
      g.t1 ?? null,
      g.config ?? '{"height":4,"mode":"scintilla"}',
      g.starter ?? 0,
      JSON.stringify(moves),
      JSON.stringify(g.by ?? moves.map((_, i) => i % 2)),
      JSON.stringify(g.at ?? []),
      g.start ?? T0,
      g.end ?? T0 + 60_000,
      g.reason ?? 'makoka',
      g.winner ?? 0,
      g.void ?? 0,
      g.opponent ?? 'tester',
      g.bot ?? null,
      g.abandoned ?? 0,
    )
    .run();
  return `K-${n}`;
}

async function answer(s: S, tester: number, survey: string, context: string, status: string, answers: Record<string, unknown>, gamesDone = 1) {
  await s.env.DB.prepare(
    `INSERT INTO pt_answers (tester_id, survey, version, context, games_done, status, answers, created_at, updated_at) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(tester, survey, context, gamesDone, status, JSON.stringify(answers), T0, T0)
    .run();
}

async function report(s: S, tester: number, game: string | null, context: string, kind: string, text: string) {
  await s.env.DB.prepare('INSERT INTO pt_reports (tester_id, game, move, context, kind, text, created_at) VALUES (?, ?, 3, ?, ?, ?, ?)')
    .bind(tester, game, context, kind, text, T0)
    .run();
}

/** Dati preparati: tre tester, partite fra tester, contro lo spirito 2, in due sullo stesso telefono e in una sessione. */
async function fixture() {
  const s = setup();
  const A = await tester(s, 'a@example.com');
  const B = await tester(s, 'b@example.com');
  const C = await tester(s, 'c@example.com');
  // fra tester, regole ufficiali
  const k1 = await game(s, {
    t0: A.id,
    t1: B.id,
    moves: [{ pos: 0, steps: 1 }, { pos: 1, steps: 0 }, { pos: 3, steps: -4, to: 1 }, { pos: 2, steps: 2 }],
    at: [T0 + 10_000, T0 + 20_000, T0 + 50_000, T0 + 60_000],
    end: T0 + 60_000,
  });
  await game(s, {
    t0: A.id,
    t1: C.id,
    config: '{"height":5,"mode":"lune"}',
    starter: 1,
    winner: 0,
    moves: [{ pos: 0, steps: 1 }, { pos: 1, steps: 2 }],
    at: [T0 + 4_000, T0 + 8_000],
    end: T0 + 120_000,
  });
  await game(s, { t0: A.id, t1: B.id, reason: 'resign', void: 1 });
  await game(s, { t0: A.id, t1: B.id, reason: 'timeout', winner: 1 });
  // contro lo spirito 2 (il bot è il posto 1: i suoi tempi non sono tempi di riflessione)
  await game(s, {
    t0: A.id,
    opponent: 'spirito',
    bot: 2,
    moves: [{ pos: 0, steps: 1 }, { pos: 1, steps: 1 }, { pos: 2, steps: 1 }],
    by: [0, 1, 0],
    at: [T0 + 5_000, T0 + 6_000, T0 + 15_000],
  });
  // in due sullo stesso telefono, lasciata a metà
  await game(s, { t0: B.id, opponent: 'locale', reason: 'abandon', winner: -1, abandoned: 1 });
  // una sessione: non si mescola con le regole ufficiali
  await s.env.DB.prepare(`INSERT INTO pt_sessions (id, name, rules, created_at, updated_at) VALUES (1, 'Prova', '{}', ?, ?)`).bind(T0, T0).run();
  await game(s, { session: 1, t0: B.id, t1: C.id });

  // questionari: tre inviati, una bozza e un saltato (che non contano)
  await answer(s, A.id, 'rapido', 'ufficiali:tester', 'inviato', { a1: 4, a3: 'nv', a2: 'Non ho capito il Volo', a5: 'Molto' }, 1);
  await answer(s, B.id, 'rapido', 'ufficiali:tester', 'inviato', { a1: 2, a3: 5, a5: 'Molto' }, 1);
  await answer(s, C.id, 'rapido', 'ufficiali:tester', 'inviato', { a1: 'nv', a3: 3, a2: '' }, 2);
  await answer(s, A.id, 'principale', 'ufficiali:tester', 'bozza', { b1: 1 });
  await answer(s, B.id, 'principale', 'ufficiali:tester', 'saltato', {});
  await answer(s, A.id, 'bot-rapido', 'ufficiali:spirito:2', 'inviato', { g1: 'Sì' });
  await answer(s, B.id, 'rapido', 's1:tester', 'inviato', { a1: 1 });
  await answer(s, A.id, 'veterano', 'tutti', 'inviato', { v1: 4, v2: 'nv', v11: 'Ho imparato a tenere il Fuoco' }, 30);

  // segnalazioni: una legata alla partita online (contesto generico), una dello spirito
  await report(s, A.id, k1, 'online:tester', 'regola', 'Il Volo non si capisce');
  await report(s, A.id, null, 'ufficiali:spirito:2', 'errore', 'Lo spirito si è fermato');
  return { s, A, B, C };
}

interface Spread { median: number | null; min: number | null; max: number | null }
interface Sub {
  key: string;
  label: string;
  games: {
    games: number;
    testers: number;
    completed: number;
    moves: Spread;
    minutes: Spread;
    lune: Spread;
    starterWins: { wins: number; games: number };
    magie: { total: number; median: number | null };
    voli: { total: number; median: number | null };
    balzi: { total: number; median: number | null };
    thinkSec: { median: number | null; n: number };
    abandoned: number;
    timeouts: number;
    resigned: number;
    voided: number;
    byRules: { height: number; mode: string; games: number; starterWins: { wins: number; games: number } }[];
  };
  surveys: { survey: string; version: number; sent: number; items: { item: string; kind: string; n: number; dist: number[]; nv: number; missing: number; median: string | null; options?: Record<string, number> }[] }[];
  open: { survey: string; item: string; code: string; context: string; gamesDone: number; answer: string }[];
  reports: { kind: string; n: number; items: { code: string; text: string; move: number | null }[] }[];
}
interface Stats { blocks: { key: string; label: string }[]; block: string; subs: Sub[] }

const stats = async (s: S, block = 'ufficiali') => (await (await s.admin().get(`/stats?block=${block}`)).json()) as Stats;

describe('statistiche', () => {
  it('mediana su scala ordinale: niente medie fra due valori diversi', () => {
    expect(ordinalMedian([])).toBeNull();
    expect(ordinalMedian([4])).toBe('4');
    expect(ordinalMedian([2, 4])).toBe('2–4');
    expect(ordinalMedian([3, 3, 1, 5])).toBe('3');
    expect(ordinalMedian([5, 1, 2])).toBe('2');
  });

  it('partite: conteggi esatti per sottoblocco, `locale` a parte, la sessione fuori dalle ufficiali', async () => {
    const { s } = await fixture();
    const st = await stats(s);
    expect(st.blocks).toEqual([
      { key: 'ufficiali', label: 'Regole ufficiali' },
      { key: 's1', label: 'Prova' },
    ]);
    expect(st.subs.map((x) => x.key)).toEqual(['tester', 'spirito:2', 'veterani', 'locale']);
    const t = st.subs[0].games;
    expect(t).toMatchObject({
      games: 3,
      testers: 3,
      completed: 2,
      starterWins: { wins: 1, games: 2 },
      moves: { median: 3, min: 2, max: 4 },
      minutes: { median: 1.5, min: 1, max: 2 },
      magie: { total: 1 },
      voli: { total: 1 },
      balzi: { total: 0 },
      thinkSec: { median: 10, n: 6 },
      abandoned: 0,
      timeouts: 1,
      resigned: 0,
      voided: 1,
    });
    expect(t.byRules).toEqual([
      { height: 4, mode: 'scintilla', games: 2, starterWins: { wins: 1, games: 1 } },
      { height: 5, mode: 'lune', games: 1, starterWins: { wins: 0, games: 1 } },
    ]);
    const sp = st.subs[1];
    expect(sp.label).toBe('Contro Falco Notturno');
    expect(sp.games).toMatchObject({ games: 1, testers: 1, thinkSec: { median: 7, n: 2 } });
    const vet = st.subs[2];
    expect(vet.label).toBe('Dopo trenta partite (tutti i contesti)');
    expect(vet.games.games).toBe(0);
    expect(vet.surveys[0]).toMatchObject({ survey: 'veterano', sent: 1 });
    expect(vet.surveys[0].items.find((i) => i.item === 'v1')).toMatchObject({ n: 1, dist: [0, 0, 0, 1, 0], median: '4' });
    expect(vet.surveys[0].items.find((i) => i.item === 'v2')).toMatchObject({ n: 0, nv: 1 });
    expect(vet.open).toEqual([expect.objectContaining({ item: 'v11', context: 'tutti', gamesDone: 30, answer: 'Ho imparato a tenere il Fuoco' })]);
    const loc = st.subs[3];
    expect(loc.label).toBe('In due sullo stesso telefono');
    expect(loc.games).toMatchObject({ games: 1, completed: 0, abandoned: 1 });
    expect(loc.surveys).toEqual([]);
    // la sessione
    const s1 = await stats(s, 's1');
    expect(s1.subs.map((x) => [x.key, x.games.games])).toEqual([['tester', 1]]);
    expect(s1.subs[0].surveys[0]).toMatchObject({ survey: 'rapido', sent: 1 });
  });

  it('questionari: N.V. e mancanti fuori dalla mediana; bozze e saltati non contano; aperte con codice e partite', async () => {
    const { s, A, C } = await fixture();
    const st = await stats(s);
    const t = st.subs[0];
    expect(t.surveys.map((x) => [x.survey, x.sent])).toEqual([['rapido', 3]]);
    const items = Object.fromEntries(t.surveys[0].items.map((i) => [i.item, i]));
    expect(items.a1).toMatchObject({ n: 2, dist: [0, 1, 0, 1, 0], nv: 1, missing: 0, median: '2–4' });
    expect(items.a3).toMatchObject({ n: 2, dist: [0, 0, 1, 0, 1], nv: 1, missing: 0, median: '3–5' });
    expect(items.a5).toMatchObject({ n: 2, missing: 1, options: { Molto: 2 } });
    expect(items.a2).toMatchObject({ kind: 'text', n: 1, missing: 2 });
    expect(t.open).toEqual([{ survey: 'rapido', item: 'a2', code: A.code, context: 'ufficiali:tester', gamesDone: 1, answer: 'Non ho capito il Volo' }]);
    expect(st.subs[1].surveys[0].items[0]).toMatchObject({ item: 'g1', n: 1, options: { Sì: 1 } });
    expect(C.code).toMatch(/^T-\d{3}$/);
  });

  it('segnalazioni per tipo, attribuite alla partita quando c\'è', async () => {
    const { s, A } = await fixture();
    const st = await stats(s);
    expect(st.subs[0].reports).toEqual([{ kind: 'regola', label: 'Regola non chiara', n: 1, items: [{ code: A.code, text: 'Il Volo non si capisce', move: 3 }] }]);
    expect(st.subs[1].reports.map((r) => [r.kind, r.n])).toEqual([['errore', 1]]);
  });

  it('blocco sconosciuto: 400', async () => {
    const s = setup();
    expect((await s.admin().get('/stats?block=x')).status).toBe(400);
  });
});

describe('export CSV', () => {
  const csv = async (s: S, name: string) => {
    const res = await s.admin().get(`/export/${name}.csv`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    return new TextDecoder().decode(bytes).trim().split('\r\n');
  };

  it('partite, mosse (una riga per mossa), risposte, segnalazioni', async () => {
    const { s, A } = await fixture();
    const partite = await csv(s, 'partite');
    expect(partite[0]).toBe('partita;blocco;avversario;spirito;tester0;tester1;teste;modalita;magie;volo;chi_inizia;vincitore;motivo;annullata;lasciata;mosse;inizio;fine;minuti;versione_app;parametri_spirito;libera');
    expect(partite).toHaveLength(1 + 7);
    const mosse = await csv(s, 'mosse');
    expect(mosse[0]).toBe('partita;n;posto;tester;pos;steps;to;tipo;ora;riflessione_ms');
    expect(mosse).toHaveLength(1 + 4 + 2 + 3);
    expect(mosse[1]).toBe(`1;1;0;${A.code};0;1;;rotazione;${new Date(T0 + 10_000).toISOString()};10000`);
    expect(mosse[2]).toContain(';magia;');
    expect(mosse[3]).toContain(';volo;');
    const risposte = await csv(s, 'risposte');
    expect(risposte[0]).toBe('tester;questionario;versione;contesto;partite;stato;domanda;risposta;aggiornato');
    expect(risposte.some((r) => r.startsWith(`${A.code};rapido;1;ufficiali:tester;1;inviato;a3;nv;`))).toBe(true);
    const segn = await csv(s, 'segnalazioni');
    expect(segn[0]).toBe('tester;partita;mossa;contesto;tipo;testo;creata');
    expect(segn).toHaveLength(3);
  });

  it('un nome sconosciuto non esiste', async () => {
    const s = setup();
    expect((await s.admin().get('/export/altro.csv')).status).toBe(404);
  });
});
