/** Note dei tester: canale libero e volontario dopo la 20ª partita completata. */
import { describe, expect, it } from 'vitest';
import { recordGame } from '../worker/play';
import { NOTE_MAX, NOTES_MIN_GAMES, NOTES_PER_DAY } from '../worker/notes';
import { setup, SIGNUP, tokenOf } from './setup';

type S = ReturnType<typeof setup>;

async function approved(s: S, email = SIGNUP.email) {
  const a = s.admin();
  expect((await s.browser().call('/api/pt/signup', { body: { ...SIGNUP, email } })).status).toBe(200);
  const list = (await (await a.get('/testers')).json()) as { testers: { id: number; email: string }[] };
  const id = list.testers.find((t) => t.email === email)!.id;
  const { link } = (await (await a.post(`/testers/${id}/approve`)).json()) as { link: string };
  const b = s.browser();
  expect((await b.call('/api/pt/enter', { body: { token: tokenOf(link) } })).status).toBe(200);
  return { id, b };
}

let n = 0;
async function games(s: S, me: number, count: number) {
  for (let i = 0; i < count; i++) {
    n++;
    s.clock.t += 60_000;
    await recordGame(s.env.DB, {
      key: `N-${n}`, session: null, room: 'ABCDE', game: n, origin: 'room', testers: [me, null],
      config: { height: 4, mode: 'scintilla' }, starter: 0, moves: [{ pos: 0, steps: 1 }], by: [0], at: [s.clock.t],
      startedAt: s.clock.t - 1000, endedAt: s.clock.t, end: { reason: 'makoka' }, winner: 0,
    });
  }
}

interface Mine { open: boolean; games: number; notes: { id: number; kind: string; text: string }[] }
const mine = async (b: Awaited<ReturnType<typeof approved>>['b']) => (await (await b.call('/api/pt/notes')).json()) as Mine;

describe('note dei tester', () => {
  it('chiuse prima della 20ª partita; si aprono alla 20ª', async () => {
    const s = setup();
    const { id, b } = await approved(s);
    await games(s, id, NOTES_MIN_GAMES - 1);
    expect(await mine(b)).toMatchObject({ open: false, games: NOTES_MIN_GAMES - 1, notes: [] });
    expect((await b.call('/api/pt/notes', { body: { kind: 'proposta', text: 'x' } })).status).toBe(403);
    await games(s, id, 1);
    expect((await mine(b)).open).toBe(true);
    expect((await b.call('/api/pt/notes', { body: { kind: 'proposta', text: 'x' } })).status).toBe(200);
  });

  it('crea, modifica e cancella; ognuno vede solo le sue', async () => {
    const s = setup();
    const a = await approved(s);
    const o = await approved(s, 'altro@example.com');
    await games(s, a.id, NOTES_MIN_GAMES);
    await games(s, o.id, NOTES_MIN_GAMES);
    expect((await a.b.call('/api/pt/notes', { body: { kind: 'osservazione', text: '  La Rabbia mi sembra poco leggibile.  ' } })).status).toBe(200);
    const [note] = (await mine(a.b)).notes;
    expect(note).toMatchObject({ kind: 'osservazione', text: 'La Rabbia mi sembra poco leggibile.' });
    expect((await mine(o.b)).notes).toEqual([]);
    expect((await o.b.call(`/api/pt/notes/${note.id}`, { method: 'DELETE' })).status).toBe(404);
    expect((await o.b.call(`/api/pt/notes/${note.id}`, { body: { kind: 'domanda', text: 'x' } })).status).toBe(404);
    expect((await a.b.call(`/api/pt/notes/${note.id}`, { body: { kind: 'domanda', text: 'Perché?' } })).status).toBe(200);
    expect((await mine(a.b)).notes[0]).toMatchObject({ kind: 'domanda', text: 'Perché?' });
    expect((await a.b.call(`/api/pt/notes/${note.id}`, { method: 'DELETE' })).status).toBe(200);
    expect((await mine(a.b)).notes).toEqual([]);
  });

  it('rifiuta tipo errato, testo vuoto o troppo lungo; al massimo 5 al giorno', async () => {
    const s = setup();
    const { id, b } = await approved(s);
    await games(s, id, NOTES_MIN_GAMES);
    for (const body of [{ kind: 'altro', text: 'x' }, { kind: 'proposta', text: '   ' }, { kind: 'proposta', text: 'x'.repeat(NOTE_MAX + 1) }, { kind: 'proposta' }, 'x']) {
      expect((await b.call('/api/pt/notes', { body })).status, JSON.stringify(body)).toBe(400);
    }
    for (let i = 0; i < NOTES_PER_DAY; i++) expect((await b.call('/api/pt/notes', { body: { kind: 'proposta', text: `n${i}` } })).status).toBe(200);
    expect((await b.call('/api/pt/notes', { body: { kind: 'proposta', text: 'una di troppo' } })).status).toBe(429);
    s.clock.t += 86_400_000 + 1000;
    expect((await b.call('/api/pt/notes', { body: { kind: 'proposta', text: 'il giorno dopo' } })).status).toBe(200);
  });

  it('senza accesso: 401', async () => {
    const s = setup();
    expect((await s.browser().call('/api/pt/notes')).status).toBe(401);
  });

  it('l\'admin le legge con il codice del tester, in CSV (BOM) e ne cancella il contenuto con il tester', async () => {
    const s = setup();
    const a = s.admin();
    const { id, b } = await approved(s);
    await games(s, id, NOTES_MIN_GAMES);
    await b.call('/api/pt/notes', { body: { kind: 'proposta', text: 'Una; nota "con" virgolette' } });
    const list = (await (await a.get('/notes')).json()) as { notes: { code: string; kind: string; text: string }[] };
    expect(list.notes).toHaveLength(1);
    expect(list.notes[0]).toMatchObject({ kind: 'proposta', text: 'Una; nota "con" virgolette' });
    expect(JSON.stringify(list)).not.toContain('@');
    const res = await a.get('/export/note.csv');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const txt = new TextDecoder().decode(bytes);
    expect(txt.split('\r\n')[0]).toBe('tester;tipo;testo;creata;modificata');
    expect(txt).toContain('"Una; nota ""con"" virgolette"');
    expect((await a.del(`/testers/${id}`)).status).toBe(200);
    expect(((await (await a.get('/notes')).json()) as { notes: unknown[] }).notes).toEqual([]);
  });
});
