/** Citazione dei tester: se il gioco sarà pubblicato, chi vuole compare per nome o nickname, dopo un numero minimo di partite. */
import { describe, expect, it } from 'vitest';
import { recordGame } from '../worker/play';
import { CREDIT_MIN_GAMES } from '../worker/credit';
import { setup, SIGNUP, tokenOf } from './setup';

type S = ReturnType<typeof setup>;
interface MeCredit {
  credit: { mode: string; text: string; games: number; min: number };
}

async function approved(s: S, email = SIGNUP.email, extra: Record<string, unknown> = {}) {
  const a = s.admin();
  const r = await s.browser().call('/api/pt/signup', { body: { ...SIGNUP, email, ...extra } });
  expect(r.status).toBe(200);
  const list = (await (await a.get('/testers')).json()) as { testers: { id: number; email: string }[] };
  const id = list.testers.find((t) => t.email === email)!.id;
  const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
  const b = s.browser();
  expect((await b.call('/api/pt/enter', { body: { token: tokenOf(link) } })).status).toBe(200);
  return { id, b };
}

let n = 0;
async function finished(s: S, me: number, other: number | null, over: Partial<Parameters<typeof recordGame>[1]> = {}) {
  n++;
  s.clock.t += 60_000;
  await recordGame(s.env.DB, {
    key: `C-${n}`,
    session: null,
    room: 'ABCDE',
    game: n,
    origin: 'room',
    testers: [me, other],
    config: { height: 4, mode: 'scintilla' },
    starter: 0,
    moves: [{ pos: 0, steps: 1 }],
    by: [0],
    at: [s.clock.t],
    startedAt: s.clock.t - 1000,
    endedAt: s.clock.t,
    end: { reason: 'makoka' },
    winner: 0,
    ...over,
  });
}

const me = async (b: Awaited<ReturnType<typeof approved>>['b']) => (await (await b.call('/api/pt/me')).json()) as MeCredit;

describe('citazione', () => {
  it('di default nessuna citazione; la soglia è un numero di partite', async () => {
    const s = setup();
    const { b } = await approved(s);
    expect((await me(b)).credit).toEqual({ mode: 'no', text: '', games: 0, min: CREDIT_MIN_GAMES, surveyDone: false });
    expect(CREDIT_MIN_GAMES).toBe(30);
  });

  it('si sceglie all\'iscrizione: con il nome o con un nickname, con il testo da mostrare', async () => {
    const s = setup();
    const { b } = await approved(s, 'a@example.com', { credit: { mode: 'nick', text: '  Falco   Grigio ' } });
    expect((await me(b)).credit).toMatchObject({ mode: 'nick', text: 'Falco Grigio' });
    const c = await approved(s, 'b@example.com', { credit: { mode: 'name', text: 'Giulia R.' } });
    expect((await me(c.b)).credit).toMatchObject({ mode: 'name', text: 'Giulia R.' });
  });

  it('valori non validi all\'iscrizione: 400 e nessun tester creato', async () => {
    const s = setup();
    for (const credit of [{ mode: 'altro', text: 'x' }, { mode: 'nick', text: '' }, { mode: 'nick', text: 'a' }, { mode: 'name', text: 'x'.repeat(41) }, 'nick', { mode: 'nick', text: 'a@b.it' }, { mode: 'nick', text: 'http://x.it' }]) {
      const r = await s.browser().call('/api/pt/signup', { body: { ...SIGNUP, credit } });
      expect(r.status, JSON.stringify(credit)).toBe(400);
    }
    expect(((await (await s.admin().get('/testers')).json()) as { testers: unknown[] }).testers).toHaveLength(0);
  });

  it('il tester cambia idea dall\'area; "no" cancella il testo', async () => {
    const s = setup();
    const { b } = await approved(s);
    expect((await b.call('/api/pt/credit', { body: { mode: 'name', text: 'Giulia Rossi' } })).status).toBe(200);
    expect((await me(b)).credit).toMatchObject({ mode: 'name', text: 'Giulia Rossi' });
    expect((await b.call('/api/pt/credit', { body: { mode: 'no', text: 'ignorato' } })).status).toBe(200);
    expect((await me(b)).credit).toMatchObject({ mode: 'no', text: '' });
    expect((await b.call('/api/pt/credit', { body: { mode: 'nick', text: '' } })).status).toBe(400);
  });

  it('chi non è approvato non può cambiarla', async () => {
    const s = setup();
    const b = s.browser();
    await b.call('/api/pt/signup', { body: SIGNUP });
    expect((await b.call('/api/pt/credit', { body: { mode: 'nick', text: 'Falco' } })).status).toBe(401);
  });

  it('le partite contate sono le completate: non annullate, non lasciate a metà, non in due sullo stesso telefono', async () => {
    const s = setup();
    const { id, b } = await approved(s);
    const { id: other } = await approved(s, 'luca@example.com');
    await finished(s, id, other);
    await finished(s, id, other, { end: { reason: 'resign', quitter: 1 } });
    await finished(s, id, other, { end: { reason: 'resign', void: true } });
    await s.env.DB.prepare(`INSERT INTO pt_games (key, room, game, origin, tester0, config, starter, moves, by, at, started_at, ended_at, reason, winner, opponent, abandoned)
      VALUES ('L1', '', 1, 'app', ?, '{}', 0, '[]', '[]', '[]', 1, 2, 'makoka', 0, 'locale', 0), ('L2', '', 1, 'app', ?, '{}', 0, '[]', '[]', '[]', 1, 2, 'abandon', -1, 'spirito', 1)`).bind(id, id).run();
    expect((await me(b)).credit.games).toBe(2);
  });

  it('admin: elenco per tester con idoneità (partite ≥ soglia) ed export CSV delle sole citazioni volute', async () => {
    const s = setup();
    const a = await approved(s, 'a@example.com', { credit: { mode: 'nick', text: 'Falco' } });
    const b = await approved(s, 'b@example.com', { credit: { mode: 'name', text: 'Luca B.' } });
    await approved(s, 'c@example.com'); // non vuole essere citato
    for (let i = 0; i < CREDIT_MIN_GAMES; i++) await finished(s, a.id, b.id);
    // b ha giocato quanto a ma non ha inviato il questionario dopo la 30ª: non è idoneo; a sì
    await s.env.DB.prepare(`INSERT INTO pt_answers (tester_id, survey, version, context, games_done, status, answers, created_at, updated_at) VALUES (?, 'veterano', 1, 'tutti', 30, 'inviato', '{}', 1, 1)`).bind(a.id).run();
    const list = (await (await s.admin().get('/testers')).json()) as { testers: { email: string; creditMode: string; creditText: string; games: number; surveyDone: boolean }[] };
    const byEmail = Object.fromEntries(list.testers.map((t) => [t.email, t]));
    expect(byEmail['a@example.com']).toMatchObject({ creditMode: 'nick', creditText: 'Falco', games: CREDIT_MIN_GAMES, surveyDone: true });
    expect(byEmail['b@example.com']).toMatchObject({ creditMode: 'name', creditText: 'Luca B.', games: CREDIT_MIN_GAMES, surveyDone: false });
    expect(byEmail['c@example.com']).toMatchObject({ creditMode: 'no', games: 0 });
    const res = await s.admin().get('/export/citazioni.csv');
    expect(res.status).toBe(200);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const lines = new TextDecoder().decode(bytes).trim().split('\r\n');
        expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('tester;modo;testo;partite;soglia;questionario_30;idoneo');
    expect(lines[1]).toBe(`T-001;nick;Falco;${CREDIT_MIN_GAMES};${CREDIT_MIN_GAMES};sì;sì`);
    expect(lines[2]).toBe(`T-002;name;Luca B.;${CREDIT_MIN_GAMES};${CREDIT_MIN_GAMES};no;no`);
  });

  it('cancellando il tester sparisce anche la citazione', async () => {
    const s = setup();
    const { id } = await approved(s, 'a@example.com', { credit: { mode: 'name', text: 'Giulia R.' } });
    expect((await s.admin().del(`/testers/${id}`)).status).toBe(200);
    const row = await s.env.DB.prepare('SELECT credit_mode, credit_text FROM testers WHERE id = ?').bind(id).first<{ credit_mode: string; credit_text: string | null }>();
    expect(row).toEqual({ credit_mode: 'no', credit_text: null });
  });
});
