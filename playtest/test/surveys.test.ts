/** Fase 3: questionari obbligatori a 1, 3 e 10 partite completate, per contesto (regole + avversario). */
import { describe, expect, it } from 'vitest';
import { recordGame, type GameRecord } from '../worker/play';
import { SURVEYS, NV, VETERAN_AT, itemsOf, type Answer, type SurveyId } from '../../src/playtest/surveys';
import { setup, SIGNUP, tokenOf } from './setup';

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

let n = 0;
/** Una partita fra tester finita (stanza), oppure un'altra variante. */
async function vsTester(s: ReturnType<typeof setup>, me: number, other: number | null, over: Partial<GameRecord> = {}) {
  n++;
  s.clock.t += 60_000;
  await recordGame(s.env.DB, {
    key: `K-${n}`,
    session: null,
    room: 'ABCDE',
    game: n,
    origin: 'room',
    testers: [me, other],
    config: { height: 6, mode: 'lune' },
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

/** Una partita dell'app (spirito o stesso telefono) scritta direttamente nell'archivio. */
async function vsApp(s: ReturnType<typeof setup>, me: number, opponent: 'spirito' | 'locale', bot: number | null, o: { session?: number | null; abandoned?: boolean } = {}) {
  n++;
  s.clock.t += 60_000;
  await s.env.DB.prepare(
    `INSERT INTO pt_games (key, session_id, room, game, origin, tester0, config, starter, moves, by, at, started_at, ended_at, reason, winner, opponent, bot, client_id, abandoned)
     VALUES (?, ?, '', 1, 'app', ?, '{"height":4,"mode":"scintilla"}', 0, '[]', '[]', '[]', ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(`c-${n}`, o.session ?? null, me, s.clock.t - 1000, s.clock.t, o.abandoned ? 'abandon' : 'makoka', o.abandoned ? -1 : 0, opponent, bot, `cid-${n}`, o.abandoned ? 1 : 0)
    .run();
}

type Due = { survey: SurveyId; context: string; played: number; afterGame: number; items: { id: string }[]; draft: Record<string, Answer> } | null;
const due = async (b: Awaited<ReturnType<typeof tester>>['b']) => ((await (await b.call('/api/pt/survey')).json()) as { due: Due }).due;

/** Risposte complete: N.V. alla scala, la prima opzione alle scelte, niente alle aperte. */
function full(id: SurveyId, experience = true): Record<string, Answer> {
  const out: Record<string, Answer> = {};
  for (const it of itemsOf(id, experience)) if (it.kind !== 'text') out[it.id] = it.kind === 'scale' ? NV : it.options![0];
  return out;
}

async function send(b: Awaited<ReturnType<typeof tester>>['b'], d: NonNullable<Due>, answers: Record<string, Answer>) {
  return b.call('/api/pt/survey', { body: { survey: d.survey, context: d.context, answers } });
}

describe('calendario dei questionari', () => {
  it('fra tester: rapido dopo 1, poi nulla fino alla 3ª (principale), poi alla 10ª (tenuta); l\'esperienza si chiede una volta', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    const { id: other } = await tester(s, 'luca@example.com');
    expect(await due(b)).toBeNull();
    await vsTester(s, me, other);
    const d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'rapido', context: 'ufficiali:tester', played: 1 });
    expect(d.items[0].id).toBe('esperienza');
    expect((await send(b, d, full('rapido'))).status).toBe(200);
    expect(await due(b)).toBeNull();
    // la 2ª partita (al posto 1, aperta dall'altro tester) conta anche per me; niente fino alla 3ª
    await vsTester(s, other, me);
    expect(await due(b)).toBeNull();
    await vsTester(s, me, other);
    expect(await due(b)).toMatchObject({ survey: 'principale', played: 3 });
  });

  it('principale alla 3ª, tenuta alla 10ª; partite annullate, lasciate a metà e sullo stesso telefono non contano', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    const { id: other } = await tester(s, 'luca@example.com');
    await vsTester(s, me, other);
    await send(b, (await due(b))!, full('rapido'));
    await vsTester(s, me, other, { end: { reason: 'forfeit', void: true } });
    await vsApp(s, me, 'locale', null);
    await vsApp(s, me, 'locale', null);
    await vsApp(s, me, 'spirito', 1, { abandoned: true });
    await vsTester(s, other, me);
    expect(await due(b)).toBeNull();
    await vsTester(s, me, other, { end: { reason: 'resign', quitter: 1 } });
    let d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'principale', played: 3 });
    expect(d.items[0].id).not.toBe('esperienza');
    expect((await send(b, d, full('principale', false))).status).toBe(200);
    for (let i = 0; i < 6; i++) await vsTester(s, me, other);
    expect(await due(b)).toBeNull();
    await vsTester(s, me, other);
    d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'tenuta', played: 10 });
  });

  it('contesti separati: regole ufficiali, ogni sessione, ogni spirito', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    const r = await s.admin().post('/sessions', { name: 'S', rules: { height: 5, mode: 'lune' }, active: true, surveyEvery: 3 });
    const sid = ((await r.json()) as { id: number }).id;
    await vsApp(s, me, 'spirito', 2);
    let d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'bot-rapido', context: 'ufficiali:spirito:2' });
    await send(b, d, full('bot-rapido'));
    await vsApp(s, me, 'spirito', 3);
    d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'bot-rapido', context: 'ufficiali:spirito:3' });
    await send(b, d, full('bot-rapido', false));
    await vsApp(s, me, 'spirito', 2, { session: sid });
    d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'bot-rapido', context: `s${sid}:spirito:2` });
  });

  it('arretrati: si propone solo il più recente, i precedenti sono saltati', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    for (let i = 0; i < 3; i++) await vsApp(s, me, 'spirito', 0);
    const d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'bot', played: 3, context: 'ufficiali:spirito:0' });
    expect(d.items[0].id).toBe('esperienza'); // il primo che si compila chiede l'esperienza
    const rows = (await s.env.DB.prepare('SELECT survey, status FROM pt_answers ORDER BY id').all<{ survey: string; status: string }>()).results;
    expect(rows).toEqual([{ survey: 'bot-rapido', status: 'saltato' }]);
  });
});

describe('compilazione', () => {
  it('bozza salvata e ripresa; invio incompleto o con valori non ammessi → 400; poi l\'esperienza resta', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    await vsApp(s, me, 'spirito', 1);
    const d = (await due(b))!;
    expect((await b.call('/api/pt/survey', { method: 'PUT', body: { survey: d.survey, context: d.context, answers: { g1: 'Sì' } } })).status).toBe(200);
    expect((await due(b))!.draft).toEqual({ g1: 'Sì' });
    expect((await send(b, d, { g1: 'Sì' })).status).toBe(400);
    expect((await send(b, d, { ...full('bot-rapido'), g2: 'Forse' })).status).toBe(400);
    expect((await send(b, d, { ...full('bot-rapido'), g4: 'x'.repeat(5000) })).status).toBe(400);
    // un questionario non dovuto non si invia
    expect((await b.call('/api/pt/survey', { body: { survey: 'tenuta', context: d.context, answers: full('tenuta') } })).status).toBe(409);
    expect((await send(b, d, full('bot-rapido'))).status).toBe(200);
    const row = await s.env.DB.prepare('SELECT survey, version, context, status, games_done, game_id, answers FROM pt_answers').first<Record<string, unknown>>();
    expect(row).toMatchObject({ survey: 'bot-rapido', version: SURVEYS['bot-rapido'].version, context: 'ufficiali:spirito:1', status: 'inviato', games_done: 1 });
    expect(row!.game_id).toBeGreaterThan(0);
    expect((await s.env.DB.prepare('SELECT experience FROM testers WHERE id = ?').bind(me).first<{ experience: string }>())!.experience).toBe('Mai o quasi mai');
  });

  it('con un questionario dovuto non si crea una stanza e non si entra in coda (409 questionario); le partite dell\'app si mandano lo stesso', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    await vsApp(s, me, 'spirito', 1);
    const r = await b.call('/api/rooms', { body: {} });
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ error: 'questionario' });
    expect((await b.call('/api/queue/ws', { headers: { upgrade: 'websocket' } })).status).toBe(409);
    await send(b, (await due(b))!, full('bot-rapido'));
    expect((await b.call('/api/rooms', { body: {} })).status).toBe(200);
  });
});

describe('segnala', () => {
  it('tipo fuori elenco, testo vuoto o troppo lungo → 400; valida → salvata con tester, partita, mossa e contesto', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    const ok = { kind: 'regola', text: 'Non capisco quando vola il gufo', game: 'c-abc12345', move: 7, context: 'ufficiali:spirito:1' };
    expect((await s.browser().call('/api/pt/report', { body: ok })).status).toBe(401);
    for (const bad of [{ ...ok, kind: 'boh' }, { ...ok, text: '  ' }, { ...ok, text: 'x'.repeat(501) }, { ...ok, move: -1 }, { ...ok, context: 'x'.repeat(200) }]) {
      const r = await b.call('/api/pt/report', { body: bad });
      expect(r.status).toBe(400);
    }
    expect((await b.call('/api/pt/report', { body: ok })).status).toBe(200);
    const row = await s.env.DB.prepare('SELECT * FROM pt_reports').first<Record<string, unknown>>();
    expect(row).toMatchObject({ tester_id: me, kind: 'regola', text: 'Non capisco quando vola il gufo', game: 'c-abc12345', move: 7, context: 'ufficiali:spirito:1' });
  });
});

describe('questionario dopo la 30ª partita', () => {
  it('esce una volta sola, con tutti i contesti insieme, dopo i questionari dovuti degli altri contesti', async () => {
    expect(VETERAN_AT).toBe(30);
    const s = setup();
    const { id: me, b } = await tester(s);
    const { id: other } = await tester(s, 'luca@example.com');
    // 19 partite contro tester e 10 contro lo spirito 2: 29 in tutto
    for (let i = 0; i < 19; i++) await vsTester(s, me, other);
    for (let i = 0; i < 10; i++) await vsApp(s, me, 'spirito', 2);
    // prima i questionari dei contesti (tenuta contro i tester, poi quello dello spirito); il veterano non c'è ancora (29 partite)
    const seen: string[] = [];
    for (let k = 0; k < 4; k++) {
      const d = await due(b);
      if (!d) break;
      seen.push(`${d.survey}@${d.context}`);
      expect((await send(b, d, full(d.survey, !!d.items.find((i) => i.id === 'esperienza')))).status).toBe(200);
    }
    expect(seen.sort()).toEqual(['bot-tenuta@ufficiali:spirito:2', 'tenuta@ufficiali:tester']);
    expect(await due(b)).toBeNull();
    // la 30ª, in qualunque contesto
    await vsApp(s, me, 'spirito', 2);
    const d = (await due(b))!;
    expect(d).toMatchObject({ survey: 'veterano', context: 'tutti', played: 30 });
    expect(d.items.map((i) => i.id)).toEqual(itemsOf('veterano', false).map((i) => i.id));
    // finché non è inviato non si gioca
    expect((await b.call('/api/rooms', { body: {} })).status).toBe(409);
    expect((await send(b, d, full('veterano', false))).status).toBe(200);
    expect(await due(b)).toBeNull();
    // le partite dopo non lo fanno tornare
    await vsApp(s, me, 'spirito', 2);
    expect(await due(b)).toBeNull();
  });

  it('non contano le partite annullate, lasciate a metà o in due sullo stesso telefono', async () => {
    const s = setup();
    const { id: me, b } = await tester(s);
    for (let i = 0; i < 12; i++) await vsApp(s, me, 'spirito', 1);
    for (let i = 0; i < 20; i++) await vsApp(s, me, 'locale', null);
    for (let i = 0; i < 5; i++) await vsApp(s, me, 'spirito', 1, { abandoned: true });
    for (let k = 0; k < 3; k++) {
      const d = await due(b);
      if (!d) break;
      await send(b, d, full(d.survey, !!d.items.find((i) => i.id === 'esperienza')));
    }
    expect(await due(b)).toBeNull(); // 12 sole partite valide
  });

  it('il veterano ripete le domande di tenuta con le stesse parole e ha una sezione sua', () => {
    const v = SURVEYS.veterano;
    expect(v.version).toBe(1);
    const t = Object.fromEntries(SURVEYS.tenuta.items.map((i) => [i.id, i]));
    for (const id of ['c4', 'c5', 'c6', 'c8']) expect(v.items.find((i) => i.id === id)).toEqual(t[id]);
    expect(v.items.some((i) => i.area === 'padronanza')).toBe(true);
    // nessuna domanda chiede una soluzione («cosa cambieresti», «vorresti che»)
    expect(v.items.map((i) => i.text).join(' ')).not.toMatch(/cambieresti|vorresti che|proponi/i);
  });
});
