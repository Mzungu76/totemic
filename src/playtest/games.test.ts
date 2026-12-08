import { beforeEach, describe, expect, it } from 'vitest';
import { QUEUE_KEY, flushGames, gameFromLog, pendingGames, queueGame, type LocalGame } from './games';
import { applySleepMove, sleepMoves } from '../domain/interlock/sleep';
import { startState } from '../online/match';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as unknown as { window: unknown }).window = { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } };
});

const G = (id: string): LocalGame => ({
  clientId: id,
  opponent: 'spirito',
  bot: 0,
  appVersion: '0.1.0',
  session: null,
  config: { height: 4, mode: 'scintilla' },
  starter: 0,
  moves: [],
  at: [],
  startedAt: 1,
  endedAt: 2,
  abandoned: true,
});

/** Un `fetch` finto: risponde con gli stati dati, in ordine; `'rete'` = errore di rete. */
function fakeFetch(answers: (number | 'rete')[]) {
  const calls: string[] = [];
  const f = (async (_url: string, init: RequestInit) => {
    calls.push((JSON.parse(String(init.body)) as LocalGame).clientId);
    const a = answers.shift() ?? 200;
    if (a === 'rete') throw new TypeError('offline');
    return new Response('{}', { status: a });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe('coda delle partite da mandare', () => {
  it('senza rete la partita resta in coda; al ritorno della rete parte una volta sola', async () => {
    queueGame(G('aaaaaaaa-1'));
    const off = fakeFetch(['rete']);
    await flushGames(off.f);
    expect(pendingGames().map((g) => g.clientId)).toEqual(['aaaaaaaa-1']);
    expect(mem.has(QUEUE_KEY)).toBe(true);
    const on = fakeFetch([200]);
    await flushGames(on.f);
    await flushGames(on.f);
    expect(on.calls).toEqual(['aaaaaaaa-1']);
    expect(pendingGames()).toEqual([]);
  });

  it('una risposta 400 scarta la partita (non ritenta all\'infinito); un errore del server la tiene', async () => {
    queueGame(G('bbbbbbbb-1'));
    queueGame(G('bbbbbbbb-2'));
    await flushGames(fakeFetch([400, 503]).f);
    expect(pendingGames().map((g) => g.clientId)).toEqual(['bbbbbbbb-2']);
  });

  it('due invii insieme non mandano due volte la stessa partita', async () => {
    queueGame(G('cccccccc-1'));
    const { f, calls } = fakeFetch([200]);
    await Promise.all([flushGames(f), flushGames(f)]);
    expect(calls).toEqual(['cccccccc-1']);
  });

  it('la partita dal registro del motore: mosse, chi inizia, fine o abbandono', () => {
    let s = startState({ starter: 1, blocks: 4, target: 1 });
    for (let i = 0; i < 3; i++) s = applySleepMove(s, sleepMoves(s)[0]);
    const g = gameFromLog(s, { clientId: 'dddddddd-1', opponent: 'locale', session: null, config: { height: 4, mode: 'scintilla' }, startedAt: 10, at: [11, 12, 13], now: 20 });
    expect(g).toMatchObject({ starter: 1, abandoned: true, endedAt: 20, appVersion: expect.any(String) });
    expect(g.moves).toEqual(s.log.map((e) => e.move));
  });
});
