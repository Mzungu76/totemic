import { describe, expect, it } from 'vitest';
import { allCount, bestStep, candidates, complexity, frontier, neighbors, OBJECTIVES, normalize, randomDims, rank, ruleKey, type GenResult } from './explore';
import { mulberry } from './stats';
import { BUILTIN_RULES } from './store';
import type { ExactStats } from './solver';

describe('laboratorio: generatore', () => {
  it('normalizza: senza spostamenti non contano limite, sonno e aquila; senza Magie non conta come si giocano', () => {
    const a = normalize({ opening: true, shift: 'none', shiftBreaks: false, shiftLimit: 3, shiftSleep: true, shiftAlign: true, shiftWho: 'birds', shiftRest: 'both', eagle: 'top', magic: 0, magicStack: 'reply' });
    expect(a).toEqual({ opening: true, shift: 'none', shiftBreaks: true, shiftLimit: 0, shiftSleep: false, shiftAlign: false, shiftWho: 'all', shiftRest: 'none', eagle: 'free', magic: 0, magicStack: 'one', magicTypes: 'both', openMax: 5, maxSteps: 5, turnExact: false, bothWays: false, fireLast: false, misere: false });
    expect(ruleKey(BUILTIN_RULES.find((r) => r.id === 'base')!)).toBe(JSON.stringify(a));
  });
  it('combina le opzioni delle versioni presenti (tutte diverse, comprese quelle che ci sono già)', () => {
    const c = candidates(BUILTIN_RULES, true);
    const keys = new Set(c.map((d) => JSON.stringify(d)));
    expect(keys.size).toBe(c.length);
    for (const r of BUILTIN_RULES.filter((x) => x.kind === 'lab')) expect(keys.has(ruleKey(r))).toBe(true);
    expect(c.length).toBeLessThan(allCount());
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
  it('regole in più, frontiera delle più semplici e passo in salita', () => {
    const base = normalize(BUILTIN_RULES.find((r) => r.id === 'base')!);
    const mag = normalize(BUILTIN_RULES.find((r) => r.id === 'magie-insieme-ap3')!);
    expect(complexity(base)).toBe(0);
    expect(complexity(mag)).toBe(3); // Magie, insieme, apertura 3
    const st = (states: number, matters: number) => ({ states, matters, startValue: 'first' }) as ExactStats;
    const mk = (d: typeof base, s: ExactStats | null): GenResult => ({ key: JSON.stringify(d), dims: d, stats: s });
    const nb = neighbors(base);
    const res = [mk(base, st(1000, 0.8)), mk(mag, st(1000, 0.7)), mk(nb[0], st(5000, 0.8)), mk(nb[1], st(500, 0.5))];
    const objs = OBJECTIVES.filter((o) => o.id === 'states' || o.id === 'matters');
    // la versione con le Magie ha più regole e numeri non migliori della base: fuori
    expect(frontier(res, objs).map((r) => r.key)).toEqual([res[0].key, res[2].key]);
    // dalla base si sale alla vicina con più posizioni
    expect(bestStep(base, res, ['states', 'matters'], true)).toEqual(nb[0]);
    expect(bestStep(nb[0], res, ['states', 'matters'], true)).toBeNull();
  });
  it('obiettivi Elo: in classifica solo le versioni con l’Elo misurato; a pari Elo conta quanto sbaglia il Medio', () => {
    const base = normalize(BUILTIN_RULES.find((r) => r.id === 'base')!);
    const nb = neighbors(base);
    const st = (elo: number[] | undefined, mediumErr?: number) => ({ states: 10, matters: 0.5, startValue: 'first', elo, mediumErr }) as ExactStats;
    const res: GenResult[] = [
      { key: JSON.stringify(base), dims: base, stats: st([0, 400, 700, 1500], 0.3) },
      { key: JSON.stringify(nb[0]), dims: nb[0], stats: st([0, 300, 600, 1400], 0.5) },
      { key: JSON.stringify(nb[1]), dims: nb[1], stats: st(undefined) },
    ];
    expect(rank(res, ['elo'], true).map((x) => x.r.key)).toEqual([res[0].key, res[1].key]);
    // Medio → Perfetto: 800 per tutti e due, ma nella seconda il Medio sbaglia di più
    expect(rank(res, ['eloNeed'], true)[0].r.key).toBe(res[1].key);
  });
});
