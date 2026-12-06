import { describe, expect, it } from 'vitest';
import { allCount, candidates, neighbors, normalize, randomDims, rank, ruleKey, type GenResult } from './explore';
import { mulberry } from './stats';
import { BUILTIN_RULES } from './store';
import type { ExactStats } from './solver';

describe('laboratorio: generatore', () => {
  it('normalizza: senza spostamenti non contano limite, sonno e aquila; senza Magie non conta come si giocano', () => {
    const a = normalize({ opening: true, shift: 'none', shiftBreaks: false, shiftLimit: 3, shiftSleep: true, eagle: 'top', magic: 0, magicStack: 'reply' });
    expect(a).toEqual({ opening: true, shift: 'none', shiftBreaks: true, shiftLimit: 0, shiftSleep: false, eagle: 'free', magic: 0, magicStack: 'one', magicTypes: 'both', openMax: 5, maxSteps: 5, turnExact: false, bothWays: false, fireLast: false, misere: false });
    expect(ruleKey(BUILTIN_RULES.find((r) => r.id === 'base')!)).toBe(JSON.stringify(a));
  });
  it('combina le opzioni delle versioni presenti (tutte diverse, comprese quelle che ci sono già)', () => {
    const c = candidates(BUILTIN_RULES, true);
    const keys = new Set(c.map((d) => JSON.stringify(d)));
    expect(keys.size).toBe(c.length);
    for (const r of BUILTIN_RULES.filter((x) => x.kind === 'lab')) expect(keys.has(ruleKey(r))).toBe(true);
    expect(c.length).toBeLessThan(candidates(BUILTIN_RULES, false).length);
    // le più rapide prima: la base senza nulla è la prima
    expect(c[0].shift).toBe('none');
    expect(c[0].magic).toBe(0);
  });
  it('classifica con più obiettivi: posto medio, patte escluse a richiesta', () => {
    const st = (states: number, matters: number, startValue: ExactStats['startValue']) => ({ states, matters, startValue }) as ExactStats;
    const res = [
      { key: 'a', stats: st(100, 0.9, 'first') },
      { key: 'b', stats: st(1000, 0.5, 'first') },
      { key: 'c', stats: st(10000, 0.95, 'draw') },
      { key: 'd', stats: null },
    ] as GenResult[];
    expect(rank(res, ['states'], false).map((x) => x.r.key)).toEqual(['c', 'b', 'a']);
    const two = rank(res, ['states', 'matters'], true);
    expect(two.map((x) => [x.r.key, x.score])).toEqual([
      ['a', 0.5],
      ['b', 0.5],
    ]);
  });
  it('tutte le opzioni: a caso e vicine (un’opzione diversa), senza doppioni', () => {
    expect(allCount()).toBeGreaterThan(100_000);
    const rand = mulberry(1);
    const base = normalize(BUILTIN_RULES.find((r) => r.id === 'base')!);
    const ns = neighbors(base);
    expect(new Set(ns.map((d) => JSON.stringify(d))).size).toBe(ns.length);
    expect(ns.some((d) => d.bothWays)).toBe(true);
    expect(ns.some((d) => d.misere)).toBe(true);
    for (let i = 0; i < 50; i++) {
      const d = randomDims(rand);
      expect(normalize(d)).toEqual(d);
    }
  });
});
