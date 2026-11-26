import { describe, expect, it } from 'vitest';
import { applyResult, expectedScore, isProvisional, kFactor, START_RATING, titleFor } from '../rating/elo';
import { checkNickname } from '../rating/nickname';

describe('Elo', () => {
  it('a parità di punteggio la probabilità è 50% e il vincitore guadagna K/2', () => {
    expect(expectedScore(1000, 1000)).toBeCloseTo(0.5);
    const [a, b] = applyResult({ rating: START_RATING, games: 0 }, { rating: START_RATING, games: 0 }, true);
    expect(a.rating).toBe(1020);
    expect(b.rating).toBe(980);
    expect(a.games).toBe(1);
  });
  it('battere un avversario più forte vale di più; il fattore K scende dopo 20 serie', () => {
    const [w] = applyResult({ rating: 1000, games: 30 }, { rating: 1400, games: 30 }, true);
    const [w2] = applyResult({ rating: 1400, games: 30 }, { rating: 1000, games: 30 }, true);
    expect(w.rating - 1000).toBeGreaterThan(w2.rating - 1400);
    expect(kFactor(5)).toBeGreaterThan(kFactor(25));
    expect(isProvisional(19)).toBe(true);
    expect(isProvisional(20)).toBe(false);
  });
  it('chi vince guadagna sempre almeno 1 punto e chi perde ne perde almeno 1', () => {
    const [w, l] = applyResult({ rating: 2000, games: 50 }, { rating: 800, games: 50 }, true);
    expect(w.rating).toBeGreaterThan(2000);
    expect(l.rating).toBeLessThan(800);
  });
  it('titoli a tema', () => {
    expect(titleFor(1000)).toBe('Apprendista');
    expect(titleFor(1100)).toBe('Sciamano');
    expect(titleFor(1750)).toBe('Spirito del Totem');
  });
});

describe('soprannomi', () => {
  it('accetta nomi normali e rifiuta quelli troppo corti, con simboli o offensivi', () => {
    expect(checkNickname('  Lupo   Grigio ')).toEqual({ ok: true, nick: 'Lupo Grigio' });
    expect(checkNickname('Zoe')).toEqual({ ok: true, nick: 'Zoe' });
    expect(checkNickname('ab')).toMatchObject({ ok: false, reason: 'length' });
    expect(checkNickname('<script>')).toMatchObject({ ok: false, reason: 'chars' });
    expect(checkNickname('F u c k')).toMatchObject({ ok: false });
    expect(checkNickname('c4zz0')).toMatchObject({ ok: false, reason: 'banned' });
    expect(checkNickname('Shiiit')).toMatchObject({ ok: false, reason: 'banned' });
  });
  it('non blocca nomi innocui che contengono sequenze vicine', () => {
    expect(checkNickname('Scacchista')).toMatchObject({ ok: true });
    expect(checkNickname('Aquila Reale')).toMatchObject({ ok: true });
    for (const n of ['Night_Wolf', 'Lucky40', 'Kiko', 'Viking_Nova', 'Fagiolo', 'Documento']) expect(checkNickname(n), n).toMatchObject({ ok: true });
  });
});
