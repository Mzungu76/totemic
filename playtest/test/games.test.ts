/** Fase 3: le partite giocate nell'app (contro gli spiriti, o in due sullo stesso telefono) arrivano al D1 e il server le rigioca. */
import { describe, expect, it } from 'vitest';
import { startState } from '../../src/online/match';
import type { MatchConfig, MoveRec } from '../../src/online/protocol';
import { applySleepMove, sleepMoves } from '../../src/domain/interlock/sleep';
import { contextOf } from '../worker/games';
import { setup, SIGNUP, tokenOf } from './setup';

async function tester(s: ReturnType<typeof setup>) {
  const a = s.admin();
  await s.browser().call('/api/pt/signup', { body: SIGNUP });
  const list = (await (await a.get('/testers')).json()) as { testers: { id: number }[] };
  const id = list.testers[0].id;
  const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
  const b = s.browser();
  expect((await b.call('/api/pt/enter', { body: { token: tokenOf(link) } })).status).toBe(200);
  return { id, b };
}

/** Mosse legali scelte a caso (seme fisso) fino alla fine della partita, o fino a `stop` mosse. */
function play(config: MatchConfig, starter: 0 | 1, stop = Infinity, seed = 7): { moves: MoveRec[]; winner: number } {
  let s = startState({ starter, blocks: config.height, target: config.mode === 'scintilla' ? 1 : 2, magie: config.magie, volo: config.volo });
  const moves: MoveRec[] = [];
  let r = seed;
  while (!s.over && moves.length < stop && moves.length < 4000) {
    const list = sleepMoves(s);
    r = (r * 1103515245 + 12345) % 2147483648;
    const m = list[r % list.length];
    moves.push({ pos: m.pos, steps: m.steps, ...(m.to !== undefined ? { to: m.to } : {}) });
    s = applySleepMove(s, m);
  }
  return { moves, winner: s.over ? (s.winner as number) : -1 };
}

const OFFICIAL: MatchConfig = { height: 4, mode: 'scintilla' };

function body(over: Record<string, unknown> = {}, config: MatchConfig = OFFICIAL, stop = Infinity) {
  const { moves } = play(config, 0, stop);
  return {
    clientId: 'c0ffee00-1111-2222-3333-444455556666',
    opponent: 'spirito',
    bot: 2,
    botLabel: 'Spirito del Corvo',
    botParams: { depth: 3 },
    appVersion: '1.2.3',
    session: null,
    config,
    starter: 0,
    moves,
    at: moves.map((_, i) => 1_000 + i * 2_000),
    startedAt: 1_000,
    endedAt: 1_000 + moves.length * 2_000,
    abandoned: false,
    ...over,
  };
}

async function rows(s: ReturnType<typeof setup>) {
  return (await s.env.DB.prepare('SELECT * FROM pt_games ORDER BY id').all<Record<string, unknown>>()).results;
}

describe('partite dell\'app nel D1', () => {
  it('una partita finita contro uno spirito: il server la rigioca e calcola il vincitore', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    const g = body();
    const r = await b.call('/api/pt/games', { body: g });
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true });
    const [row] = await rows(s);
    expect(row).toMatchObject({
      opponent: 'spirito',
      bot: 2,
      bot_label: 'Spirito del Corvo',
      app_version: '1.2.3',
      client_id: g.clientId,
      tester0: me,
      tester1: null,
      session_id: null,
      reason: 'makoka',
      winner: play(OFFICIAL, 0).winner,
      abandoned: 0,
      origin: 'app',
    });
    expect(JSON.parse(row.bot_params as string)).toEqual({ depth: 3 });
    expect(JSON.parse(row.moves as string)).toEqual(g.moves);
    // chi ha fatto ogni mossa lo dice il motore
    expect(JSON.parse(row.by as string)).toHaveLength(g.moves.length);
  });

  it('in due sullo stesso telefono: nessuno spirito', async () => {
    const s = setup();
    const { b } = await tester(s);
    expect((await b.call('/api/pt/games', { body: body({ opponent: 'locale', bot: undefined, botLabel: undefined, botParams: undefined }) })).status).toBe(200);
    expect((await rows(s))[0]).toMatchObject({ opponent: 'locale', bot: null, bot_label: null, bot_params: null });
  });

  it('lo stesso clientId due volte: una riga sola (l\'app ritenta dopo un errore di rete)', async () => {
    const s = setup();
    const { b } = await tester(s);
    expect((await b.call('/api/pt/games', { body: body() })).status).toBe(200);
    expect((await b.call('/api/pt/games', { body: body() })).status).toBe(200);
    expect(await rows(s)).toHaveLength(1);
  });

  it('mosse illegali, mosse dopo la fine o partita non finita e non abbandonata: 400', async () => {
    const s = setup();
    const { b } = await tester(s);
    const g = body();
    const bad = [
      { ...g, moves: [{ pos: 99, steps: 1 }, ...g.moves.slice(1)] },
      { ...g, moves: [...g.moves, g.moves[0]], at: [...g.at, 9e9] },
      body({}, OFFICIAL, 3),
      { ...g, at: g.at.slice(1) },
      { ...g, clientId: 'x' },
      { ...g, opponent: 'tester' },
      { ...g, config: { height: 9, mode: 'lune' } },
    ];
    for (const x of bad) {
      const r = await b.call('/api/pt/games', { body: x });
      expect(r.status).toBe(400);
      expect(await r.json()).toMatchObject({ error: 'partita_non_valida' });
    }
    expect(await rows(s)).toHaveLength(0);
  });

  it('abbandonata a metà: reason «abandon», nessun vincitore', async () => {
    const s = setup();
    const { b } = await tester(s);
    expect((await b.call('/api/pt/games', { body: body({ abandoned: true, clientId: 'abandon-0000-0001' }, OFFICIAL, 5) })).status).toBe(200);
    expect((await rows(s))[0]).toMatchObject({ reason: 'abandon', winner: -1, abandoned: 1 });
  });

  it('persa per tempo (orologio dell\'allenamento): reason «timeout», vince l\'altro; solo a partita non finita', async () => {
    const s = setup();
    const { b } = await tester(s);
    expect((await b.call('/api/pt/games', { body: body({ flagged: 0, clientId: 'flag-0000-0001' }, OFFICIAL, 4) })).status).toBe(200);
    expect((await rows(s))[0]).toMatchObject({ reason: 'timeout', winner: 1, abandoned: 0 });
    expect((await b.call('/api/pt/games', { body: body({ flagged: 1, clientId: 'flag-0000-0002' }) })).status).toBe(400);
    expect((await b.call('/api/pt/games', { body: body({ flagged: 1, abandoned: true, clientId: 'flag-0000-0003' }, OFFICIAL, 4) })).status).toBe(400);
  });

  it('regole: senza sessione solo le ufficiali; con una sessione (anche chiusa nel frattempo) solo le sue', async () => {
    const s = setup();
    const { b } = await tester(s);
    const rules: MatchConfig = { height: 4, mode: 'scintilla', magie: 1, volo: false };
    // regole diverse dalle ufficiali senza sessione: rifiutate
    expect((await b.call('/api/pt/games', { body: body({}, rules) })).status).toBe(400);
    const r = await s.admin().post('/sessions', { name: 'S', rules: { ...rules, clockS: 0 }, active: true, surveyEvery: 3 });
    const sid = ((await r.json()) as { id: number }).id;
    // sessione che non esiste: rifiutata
    expect((await b.call('/api/pt/games', { body: body({ session: 999 }, rules) })).status).toBe(400);
    // regole della sessione: ok, anche se nel frattempo è stata spenta (la coda dell'app manda dopo)
    await s.admin().post(`/sessions/${sid}`, { name: 'S', rules: { ...rules, clockS: 0 }, active: false, surveyEvery: 3 });
    expect((await b.call('/api/pt/games', { body: body({ session: sid }, rules) })).status).toBe(200);
    // regole diverse da quelle della sessione: rifiutate
    expect((await b.call('/api/pt/games', { body: body({ session: sid, clientId: 'other-0000-0002' }) })).status).toBe(400);
    expect((await rows(s))[0]).toMatchObject({ session_id: sid });
  });

  it('solo un tester entrato può mandare partite', async () => {
    const s = setup();
    expect((await s.browser().call('/api/pt/games', { body: body() })).status).toBe(401);
  });

  it('contesto per i questionari: regole e avversario', () => {
    expect(contextOf({ session: null, opponent: 'tester', bot: null })).toBe('ufficiali:tester');
    expect(contextOf({ session: 3, opponent: 'spirito', bot: 2 })).toBe('s3:spirito:2');
    expect(contextOf({ session: null, opponent: 'locale', bot: null })).toBe('ufficiali:locale');
  });
});
