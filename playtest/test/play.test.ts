import { describe, expect, it } from 'vitest';
import { quitDelayMs, recordGame, type GameRecord } from '../worker/play';
import { ensureSchema } from '../worker/db';
import { setup, SIGNUP, tokenOf } from './setup';

/** Un tester approvato ed entrato dal suo link (iscrizione con privacy e accordo accettati). */
async function tester(s: ReturnType<typeof setup>, email = SIGNUP.email) {
  const a = s.admin();
  await s.browser().call('/api/pt/signup', { body: { ...SIGNUP, email } });
  const list = (await (await a.get('/testers')).json()) as { testers: { id: number; email: string }[] };
  const id = list.testers.find((t) => t.email === email)!.id;
  const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
  const b = s.browser();
  expect((await b.call('/api/pt/enter', { body: { token: tokenOf(link) } })).status).toBe(200);
  return { id, b };
}

const RULES = { height: 5, mode: 'lune', magie: 1, volo: false, clockS: 0 };

async function newSession(s: ReturnType<typeof setup>, body: Record<string, unknown> = {}) {
  const r = await s.admin().post('/sessions', { name: 'Sessione 1', rules: RULES, active: true, surveyEvery: 3, ...body });
  expect(r.status).toBe(200);
  return ((await r.json()) as { id: number }).id;
}

describe('sessioni (admin)', () => {
  it('crea, modifica e attiva; le regole passano dalla stessa pulizia del server', async () => {
    const s = setup();
    const a = s.admin();
    expect((await a.post('/sessions', { name: '', rules: RULES })).status).toBe(400);
    expect((await a.post('/sessions', { name: 'X', startsAt: 2000, endsAt: 1000 })).status).toBe(400);
    const id = await newSession(s, { rules: { ...RULES, magie: 9, clockS: 5 } });
    let list = (await (await a.get('/sessions')).json()) as { sessions: Record<string, unknown>[] };
    expect(list.sessions[0]).toMatchObject({ id, name: 'Sessione 1', active: true, open: true, surveyEvery: 3, quitPenalty: true, games: 0, rules: { height: 5, mode: 'lune', volo: false } });
    expect(list.sessions[0].rules).not.toHaveProperty('magie');
    expect((await a.post(`/sessions/${id}`, { name: 'Sessione 1b', rules: RULES, active: false, quitPenalty: false })).status).toBe(200);
    list = (await (await a.get('/sessions')).json()) as { sessions: Record<string, unknown>[] };
    expect(list.sessions[0]).toMatchObject({ name: 'Sessione 1b', active: false, open: false, quitPenalty: false, rules: RULES });
    expect((await a.post('/sessions/999', { name: 'Y' })).status).toBe(404);
  });

  it('le API delle sessioni non si aprono con il cookie di un tester', async () => {
    const s = setup();
    const { b } = await tester(s);
    expect((await b.call('/api/pt/admin/sessions')).status).toBeGreaterThanOrEqual(400);
  });
});

describe('partite fra tester', () => {
  it('solo un tester entrato vede le sessioni aperte, con le loro regole', async () => {
    const s = setup();
    expect((await s.browser().call('/api/pt/play')).status).toBe(401);
    const { b } = await tester(s);
    const id = await newSession(s);
    await newSession(s, { name: 'Spenta', active: false });
    await newSession(s, { name: 'Futura', startsAt: s.clock.t + 3_600_000 });
    await newSession(s, { name: 'Finita', endsAt: s.clock.t - 1 });
    const r = (await (await b.call('/api/pt/play')).json()) as { code: string; sessions: { id: number; name: string; rules: unknown }[] };
    expect(r.code).toBe('T-001');
    expect(r.sessions).toEqual([{ id, name: 'Sessione 1', note: '', rules: RULES, endsAt: null }]);
  });

  it('stanza privata: regole e sessione dal server, mai dal client; chi non è tester non entra', async () => {
    const s = setup();
    const id = await newSession(s);
    expect((await s.browser().call('/api/rooms', { body: { session: id } })).status).toBe(401);
    const { b } = await tester(s);
    expect((await b.call('/api/rooms', { body: { session: 999 } })).status).toBe(409);
    const r = await b.call('/api/rooms', { body: { session: id, config: { height: 6, magie: 3 } } });
    expect(r.status).toBe(200);
    const { room } = (await r.json()) as { room: string };
    expect(s.rooms).toHaveLength(1);
    expect(s.rooms[0].name).toBe(room);
    expect(JSON.parse(s.rooms[0].body)).toEqual({ room, config: RULES, session: id, origin: 'room' });
  });

  it('collegamenti a stanza e coda: il Worker dice chi è il tester e riscrive le intestazioni del client', async () => {
    const s = setup();
    const id = await newSession(s, { quitPenalty: false });
    const { id: me, b } = await tester(s);
    await b.call('/api/rooms/ABCDE/ws', { headers: { upgrade: 'websocket', 'x-pt-tester': '999' } });
    expect(s.rooms.at(-1)).toMatchObject({ name: 'ABCDE', url: 'https://room/ABCDE/ws' });
    expect(s.rooms.at(-1)!.headers).toMatchObject({ upgrade: 'websocket', 'x-pt-tester': String(me) });
    expect((await b.call('/api/queue/ws?session=999', { headers: { upgrade: 'websocket' } })).status).toBe(409);
    await b.call(`/api/queue/ws?session=${id}`, { headers: { upgrade: 'websocket', 'x-pt-config': '{"height":4}', 'x-pt-penalty': '1' } });
    expect(s.lobby.at(-1)!.headers).toMatchObject({ 'x-pt-tester': String(me), 'x-pt-session': String(id), 'x-pt-penalty': '0' });
    expect(JSON.parse(s.lobby.at(-1)!.headers['x-pt-config'])).toEqual(RULES);
    expect((await s.browser().call('/api/queue/ws?session=' + id)).status).toBe(401);
  });
});

describe('archivio', () => {
  const game = (key: string, over: Partial<GameRecord> = {}): GameRecord => ({
    key,
    session: 1,
    room: 'ABCDE',
    game: 1,
    origin: 'queue',
    testers: [1, 2],
    config: { height: 5, mode: 'lune', magie: 1 },
    starter: 0,
    moves: [{ pos: 0, steps: 3 }, { pos: 1, steps: 2 }, { pos: 2, steps: -4, to: 0 }],
    by: [0, 1, 0],
    at: [11_000, 14_500, 20_000],
    startedAt: 10_000,
    endedAt: 21_000,
    end: { reason: 'makoka' },
    winner: 0,
    ...over,
  });

  it('una partita si scrive una volta sola e l\'admin la rivede con mosse e tempi di riflessione', async () => {
    const s = setup();
    await tester(s);
    await tester(s, 'luca@example.com');
    const id = await newSession(s);
    expect(id).toBe(1);
    expect(await recordGame(s.env.DB, game('ABCDE-1'))).toBe(true);
    expect(await recordGame(s.env.DB, game('ABCDE-1'))).toBe(false);
    const a = s.admin();
    const list = (await (await a.get('/games?session=1')).json()) as { games: Record<string, unknown>[] };
    expect(list.games).toHaveLength(1);
    expect(list.games[0]).toMatchObject({ testers: ['T-001', 'T-002'], moveCount: 3, reason: 'makoka', winner: 0, void: false, origin: 'queue' });
    const one = (await (await a.get(`/games/${list.games[0].id}`)).json()) as { game: Record<string, unknown> };
    expect(one.game).toMatchObject({ moves: game('x').moves, by: [0, 1, 0], think: [1000, 3500, 5500], config: { magie: 1 } });
    expect((await (await a.get('/sessions')).json()) as unknown).toMatchObject({ sessions: [{ games: 1 }] });
    expect((await a.get('/games/99')).status).toBe(404);
  });

  it('attesa in coda per chi abbandona spesso: stesse soglie dell\'app, sulle ultime partite del playtest', async () => {
    const s = setup();
    await ensureSchema(s.env.DB, 0);
    const quit = (k: string, seat: 0 | 1, t: number) => recordGame(s.env.DB, game(k, { session: null, endedAt: t, end: { reason: 'resign', quitter: seat }, winner: seat === 0 ? 1 : 0 }));
    await quit('A-1', 0, 1);
    expect(await quitDelayMs(s.env.DB, 1)).toBe(0);
    await quit('A-2', 0, 2);
    expect(await quitDelayMs(s.env.DB, 1)).toBe(30_000);
    expect(await quitDelayMs(s.env.DB, 2)).toBe(0); // ha abbandonato l'altro
    await quit('A-3', 0, 3);
    expect(await quitDelayMs(s.env.DB, 1)).toBe(60_000);
    // dieci partite regolari dopo: gli abbandoni escono dalla finestra
    for (let i = 0; i < 10; i++) await recordGame(s.env.DB, game(`B-${i}`, { session: null, endedAt: 100 + i }));
    expect(await quitDelayMs(s.env.DB, 1)).toBe(0);
  });
});
