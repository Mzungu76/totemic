import { beforeEach, describe, expect, it } from 'vitest';
import { awardDaily, awardSeries, getProgress, resetProgress } from './progressStore';

// la localStorage non c'è nei test di dominio: si prova la logica con una memoria finta
const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as unknown as { window: unknown }).window = { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } };
  resetProgress();
});

describe('due scale di punteggio', () => {
  it('contro i bot cambia solo l\'allenamento; online solo quella ufficiale; la partita singola non conta', () => {
    awardSeries('bot-1', { kind: 'bot', level: 3 }, true, true, '2026-11-29');
    let p = getProgress();
    expect(p.training.rating).toBeGreaterThan(1000);
    expect(p.rating).toEqual({ rating: 1000, games: 0 });
    awardSeries('online-1', { kind: 'online' }, true, true, '2026-11-29', 1000);
    p = getProgress();
    expect(p.rating.rating).toBeGreaterThan(1000);
    expect(p.rating.games).toBe(1);
    const before = getProgress().training.rating;
    awardSeries('bot-2', { kind: 'bot', level: 0 }, true, false, '2026-11-29'); // partita singola
    expect(getProgress().training.rating).toBe(before);
  });
  it('online fuori classifica (Scintilla, 4 o 5 teste): solo esperienza, niente bravura né giorno di costanza', () => {
    const a = awardSeries('online-x', { kind: 'online', ranked: false }, true, false, '2026-11-29', 1000);
    const p = getProgress();
    expect(a.points).toBeGreaterThan(0);
    expect(a.delta).toBe(0);
    expect(p.rating).toEqual({ rating: 1000, games: 0 });
    expect(p.training.games).toBe(0);
    expect(p.active['2026-11']).toBeUndefined();
    expect(p.total).toBe(a.points);
  });
  it('il Makoka del giorno è un allenamento: non cambia nessuna bravura (conta solo come giorno attivo e dà esperienza)', () => {
    const a = awardDaily('2026-11-29', true, 3, 1, 3);
    const p = getProgress();
    expect(a.delta).toBe(0);
    expect(p.rating.games).toBe(0);
    expect(p.training.games).toBe(0);
    expect(a.points).toBeGreaterThan(0);
  });
});
