import { describe, expect, it } from 'vitest';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canFear, canRage, canRageAnimal, canSleep, feuds, fxBudgetSpent, groupAt, inOpening, isRounds, isSpezza, sealedJoints, sleepMoves, splitInfo, stateLocks, tokensLeft, withRounds, withSpezza } from '../interlock/sleep';
import { spezzaCompactMoves } from '../interlock/spezzaBot';
import { createRng } from '../model/rng';

/** Tre giri con Spezza e Sigilla (ritirata dall'app, il motore resta). */
const game = (n: number, starter: 0 | 1 = 0, target = 2): IState => withSpezza(withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), target, 0, false));
const key = (m: IMove) => `${m.pos},${m.steps},${m.to ?? ''}`;
/** Tre giri senza effetti (il gioco base, in app fino al 03/12/2026). */
const classic = (n: number, starter: 0 | 1 = 0, target = 2): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), target, 0, false);
/** Tre giri come in app: 3 gettoni a testa per la partita. */
// il gioco ufficiale senza il Volo (il Volo ha i suoi test in volo.test.ts)
const tokens = (n: number, starter: 0 | 1 = 0, target = 2): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), target, undefined, false);
/** Giro in corso con i gettoni, apertura finita. */
const tokPlaying = (o: number[], tok: [number, number], current: 0 | 1 = 0, pts: [number, number] = [0, 0], lap = 1): IState => {
  const g = tokens(o.length, current);
  return { ...g, o, turn: 9, sleep: { ...g.sleep!, open: o.map(() => 1), tok, tokG: tok, rounds: { pts, lap } } };
};

describe('Tre giri in app: 3 gettoni per la partita, +1 allo spareggio', () => {
  it('parte con 3 gettoni a testa; in apertura niente effetti, dopo Sonno e Rabbia (non la Paura)', () => {
    const g = tokens(4);
    expect(g.sleep!.tok).toEqual([3, 3]);
    expect(tokensLeft(g, 1)).toBe(3);
    expect(canSleep({ ...g, turn: 1 })).toBe(false);
    expect(canRage({ ...g, turn: 1 })).toBe(false);
    expect(sleepMoves(g).every((m) => m.steps > 0)).toBe(true);
    const s = tokPlaying([0, 2, 2, 4], [3, 3]);
    expect(canSleep(s)).toBe(true);
    expect(canRage(s)).toBe(true);
    expect(canFear(s)).toBe(false);
    const ms = sleepMoves(s);
    expect(ms.filter((m) => m.steps === 0).map((m) => m.pos)).toEqual([0, 1, 2, 3]);
    expect(ms.some((m) => m.steps === -1)).toBe(true);
    expect(ms.some((m) => m.steps === -2 || m.steps === -3)).toBe(false);
  });

  it('ogni effetto costa un gettone, a zero gettoni niente effetti; ogni animale ne riceve uno per giro', () => {
    let s = tokPlaying([0, 2, 2, 4], [1, 3]);
    s = applySleepMove(s, { pos: 3, steps: 0 }); // il giocatore 0 addormenta il gufo
    expect(s.sleep!.tok).toEqual([0, 3]);
    expect(s.current).toBe(1);
    s = applySleepMove(s, sleepMoves(s).find((m) => m.steps > 0)!); // l'avversario gira (il gufo si risveglia)
    expect(canSleep(s)).toBe(false);
    expect(canRage(s)).toBe(false);
    expect(sleepMoves(s).every((m) => m.steps > 0)).toBe(true);
    const t = applySleepMove(tokPlaying([0, 2, 2, 4], [3, 3], 1), { pos: 1, steps: -1 }); // Rabbia sul bisonte, allineato: si stacca
    expect(t.o).toEqual([0, 3, 2, 4]);
    expect(t.sleep!.tok).toEqual([3, 2]);
    expect(canRageAnimal({ ...t, sleep: { ...t.sleep!, angry: -1 }, current: 1 }, 1)).toBe(false); // già toccato in questo giro
  });

  it('i gettoni non tornano a fine giro; allo spareggio uno in più a testa, fino a 3', () => {
    // giro 1: vince il giocatore 0 (Makoka), con gettoni 1 e 3
    const a = applySleepMove(tokPlaying([0, 0, 0, 5], [1, 3]), { pos: 3, steps: 1 });
    expect(a.sleep!.rounds).toEqual({ pts: [1, 0], lap: 2 });
    expect(a.sleep!.tok).toEqual([1, 3]);
    expect(a.sleep!.tokG).toEqual([1, 3]);
    expect(a.log.at(-1)!.lapRefill).toBeUndefined();
    expect(a.sleep!.slept).toEqual([]);
    // giro 2 sull'1-0: vince il giocatore 1, si va allo spareggio: 1 → 2, 3 resta 3
    const b = applySleepMove(tokPlaying([0, 0, 0, 5], [1, 3], 1, [1, 0], 2), { pos: 3, steps: 1 });
    expect(b.sleep!.rounds).toEqual({ pts: [1, 1], lap: 3 });
    expect(b.sleep!.tok).toEqual([2, 3]);
    expect(b.log.at(-1)!.lapRefill).toBe(true);
    // Scintilla: un giro solo, nessun reintegro
    const c = withRounds(createGameFrom([1, 1, 1, 1], 0), 1, undefined, false);
    expect(c.sleep!.tok).toEqual([3, 3]);
  });

  it('il bot dosa gli effetti: nel primo giro della Tre Lune ne spende al massimo uno', () => {
    const s = tokPlaying([0, 2, 2, 4], [3, 3]);
    expect(fxBudgetSpent(s)).toBe(false);
    expect(fxBudgetSpent({ ...s, sleep: { ...s.sleep!, tok: [2, 3] } })).toBe(true);
    // secondo giro: in vantaggio due su tre (3 → 2), sotto tutti
    const lead = { ...s, sleep: { ...s.sleep!, tok: [2, 3] as [number, number], tokG: [3, 3] as [number, number], rounds: { pts: [1, 0] as [number, number], lap: 2 } } };
    expect(fxBudgetSpent(lead)).toBe(false);
    expect(fxBudgetSpent({ ...lead, sleep: { ...lead.sleep, tok: [1, 3] } })).toBe(true);
    const behind = { ...lead, sleep: { ...lead.sleep, tok: [1, 3] as [number, number], rounds: { pts: [0, 1] as [number, number], lap: 2 } } };
    expect(fxBudgetSpent(behind)).toBe(false);
  });

  it('i bot giocano partite complete con mosse legali, effetti compresi', () => {
    const rng = createRng(31);
    let fx = 0;
    for (let k = 0; k < 6; k++) {
      let s = tokens(4 + (k % 2), (k % 2) as 0 | 1);
      let guard = 0;
      while (!s.over && guard++ < 800) {
        const m = botSleepMove(s, k % 3, () => rng.next());
        expect(sleepMoves(s).some((x) => key(x) === key(m))).toBe(true);
        if (m.steps <= 0) fx++;
        s = applySleepMove(s, m);
        expect(s.sleep!.tok!.every((t) => t >= 0 && t <= 3)).toBe(true);
      }
      expect(s.over).toBe(true);
      expect(Math.max(...s.sleep!.rounds!.pts)).toBe(2);
    }
    expect(fx).toBeGreaterThan(0);
  }, 120_000);
});
/** Giro in corso, apertura finita, con questi orientamenti e sigilli. */
const playing = (o: number[], current: 0 | 1 = 0, pts: [number, number] = [0, 0], lap = 1, seals: number[] = []): IState => {
  const g = game(o.length, current);
  return { ...g, o, turn: 9, sleep: { ...g.sleep!, open: o.map(() => 1), seals, rounds: { pts, lap } } };
};

describe('Tre giri senza effetti (il gioco base, motore conservato)', () => {
  it('niente effetti e niente Spezza: solo rotazioni (apertura, poi gruppi incollati e stop al primo allineamento)', () => {
    const g = classic(5);
    expect(isSpezza(g)).toBe(false);
    expect(canSleep({ ...g, turn: 1 })).toBe(false);
    const s: IState = { ...g, o: [0, 0, 0, 3, 3], turn: 9, sleep: { ...g.sleep!, open: [1, 1, 1, 1, 1] } };
    expect(splitInfo(s, 1)).toBeNull();
    expect(sleepMoves(s).every((m) => m.steps > 0)).toBe(true);
    expect(sleepMoves(s).map((m) => `${m.pos}:${m.steps}`)).toEqual(['3:1', '3:2', '3:3']);
  });

  it('gli stati raggiungibili in un giro sono quelli del gioco senza effetti (1.966 a 4 teste, 12.426 a 5)', () => {
    for (const [n, want] of [[4, 1966], [5, 12_426]] as const) {
      const start = classic(n, 0, 1);
      const k = (s: IState) => `${s.o.join('')}|${inOpening(s) ? 1 : 0}`;
      const seen = new Set<string>([k(start)]);
      const stack = [start];
      while (stack.length) {
        const s = stack.pop()!;
        for (const m of sleepMoves(s)) {
          const t = applySleepMove(s, m);
          if (t.over) continue;
          const kk = k(t);
          if (!seen.has(kk)) {
            seen.add(kk);
            stack.push(t);
          }
        }
      }
      expect(seen.size).toBe(want);
    }
  }, 60_000);

  it('i bot giocano partite complete con mosse legali, e il bot compatto genera le mosse del motore', () => {
    const rng = createRng(23);
    for (let k = 0; k < 8; k++) {
      let s = classic(4 + (k % 3), (k % 2) as 0 | 1);
      let guard = 0;
      while (!s.over && guard++ < 800) {
        expect(spezzaCompactMoves(s).map(key).sort()).toEqual(sleepMoves(s).map(key).sort());
        const m = botSleepMove(s, k % 4, () => rng.next());
        expect(sleepMoves(s).some((x) => key(x) === key(m))).toBe(true);
        expect(m.steps).toBeGreaterThan(0);
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
      expect(Math.max(...s.sleep!.rounds!.pts)).toBe(2);
    }
  }, 120_000);
});

describe('Tre giri con Spezza e Sigilla (fuori dall\'app, motore conservato)', () => {
  it('parte dal totem allineato con l’apertura; niente effetti', () => {
    const g = game(4);
    expect(isRounds(g)).toBe(true);
    expect(isSpezza(g)).toBe(true);
    expect(g.o).toEqual([0, 0, 0, 0]);
    expect(inOpening(g)).toBe(true);
    expect(g.sleep!.rounds).toEqual({ pts: [0, 0], lap: 1 });
    const t1 = { ...g, turn: 1 };
    expect(canSleep(t1)).toBe(false);
    expect(canRage(t1)).toBe(false);
    expect(canFear(t1)).toBe(false);
    // in apertura una testa sola, senza tornare al Fuoco, e non si spezza
    expect(sleepMoves(g)).toHaveLength(4 * 5);
    expect(sleepMoves(g).every((m) => m.steps > 0)).toBe(true);
  });

  it('Spezza: dalla testa a metà del gruppo girano lei e quelle sopra; il giunto riceve il sigillo', () => {
    // Orso 0, Bisonte 0, Lupo 0 sul Fuoco; Puma e Gufo a 3; Aquila a 1
    const s = playing([0, 0, 0, 3, 3, 1]);
    expect(splitInfo(s, 1)).toEqual({ lo: 1, hi: 2, members: [1, 2], above: 3, max: 3 });
    expect(splitInfo(s, 0)?.members).toEqual([0, 1, 2]); // staccare dal Fuoco
    expect(splitInfo(s, 3)).toBeNull(); // la testa più bassa di un gruppo libero: rotazione normale
    expect(splitInfo(s, 4)).toEqual({ lo: 4, hi: 4, members: [4], above: 4, max: 4 });
    const n = applySleepMove(s, { pos: 1, steps: -3, to: 3 });
    expect(n.o).toEqual([0, 3, 3, 3, 3, 1]);
    expect(n.sleep!.seals).toEqual([1]);
    expect(sealedJoints(n)).toEqual([false, true, false, false, false, false]);
    expect(n.log.at(-1)!.split).toBe(1);
    expect(n.log.at(-1)!.gluedAbove).toBe(true);
    expect(n.current).toBe(1);
    // il giunto sigillato non si spezza più (dalla testa 1); da altre teste sì
    expect(splitInfo(n, 1)).toBeNull();
    expect(splitInfo(n, 2)).not.toBeNull();
    expect(() => applySleepMove(n, { pos: 1, steps: -3, to: 1 })).toThrow();
    // non si va oltre il primo allineamento con la testa sopra
    expect(() => applySleepMove(s, { pos: 1, steps: -3, to: 4 })).toThrow();
  });

  it('teste in lite: il giunto appena spezzato non si richiude nella mossa subito dopo', () => {
    const s = playing([0, 0, 0, 3, 3, 1]);
    const n = applySleepMove(s, { pos: 1, steps: -3, to: 3 }); // Bisonte e Lupo raggiungono il Puma: gruppo 1..4 sopra il giunto 1
    expect(n.sleep!.hot).toBe(1);
    expect(feuds(n)).toEqual([{ joint: 1, heads: [0, 1], color: expect.any(String) }]);
    const back = sleepMoves(n).filter((m) => m.pos === 1 && m.steps > 0);
    expect(back.map((m) => m.steps)).toEqual([1, 2]); // 3 scatti richiuderebbero il giunto con l'Orso
    expect(() => applySleepMove(n, { pos: 1, steps: 3 })).toThrow();
    // dopo la mossa dell'avversario la lite finisce
    const t = applySleepMove(n, { pos: 5, steps: 1 });
    expect(t.sleep!.hot).toBeUndefined();
    expect(feuds(t)).toEqual([]);
    // staccare dal Fuoco: in lite c'è solo la base
    const f = applySleepMove(playing([0, 0, 3, 3]), { pos: 0, steps: -3, to: 2 });
    expect(feuds(f)[0].heads).toEqual([0]);
    expect(sleepMoves(f).some((m) => m.pos === 0 && m.steps === 4)).toBe(false);
  });

  it('nessuna rottura si annulla subito: dopo Spezza l’avversario non può rifare gli stessi orientamenti', () => {
    const rng = createRng(11);
    let splits = 0;
    for (let k = 0; k < 150; k++) {
      let s = game(4 + (k % 3), (k % 2) as 0 | 1);
      let guard = 0;
      while (!s.over && guard++ < 400) {
        const ms = sleepMoves(s);
        const m = ms[Math.floor(rng.next() * ms.length)];
        const n = applySleepMove(s, m);
        if (m.steps === -3 && !n.over && n.current !== s.current) {
          splits++;
          for (const r of sleepMoves(n)) expect(applySleepMove(n, r).o.join()).not.toBe(s.o.join());
        }
        s = n;
      }
    }
    expect(splits).toBeGreaterThan(200);
  }, 120_000);

  it('la rotazione normale resta: dalla testa più bassa gira tutto il gruppo, e chi completa il totem vince il giro', () => {
    const s = playing([0, 0, 0, 5], 0);
    const n = applySleepMove(s, { pos: 3, steps: 1 });
    expect(n.over).toBe(false);
    expect(n.sleep!.rounds).toEqual({ pts: [1, 0], lap: 2 });
    expect(n.o).toEqual([0, 0, 0, 0]);
    expect(inOpening(n)).toBe(true);
    expect(n.current).toBe(1);
  });

  it('staccare dal Fuoco; Spezza non completa mai il totem; a ogni giro i sigilli si tolgono', () => {
    const s = playing([0, 5, 5, 5], 0, [0, 0], 1, [3]);
    const n = applySleepMove(s, { pos: 0, steps: -3, to: 1 }); // la base si stacca dal Fuoco: giunto 0 sigillato
    expect(n.o).toEqual([1, 5, 5, 5]);
    expect(n.sleep!.seals).toEqual([3, 0]);
    const t = playing([0, 5, 5, 5], 0, [0, 0], 1, [2]);
    const w = applySleepMove(t, { pos: 1, steps: 1 }); // rotazione del gruppo 5,5,5
    expect(w.sleep!.rounds).toEqual({ pts: [1, 0], lap: 2 });
    expect(w.sleep!.seals).toEqual([]);
    const u = playing([3, 3, 3, 3], 1, [1, 1], 3);
    const v = applySleepMove(u, { pos: 2, steps: -3, to: 3 });
    expect(v.o).toEqual([3, 3, 0, 0]);
    expect(v.sleep!.seals).toEqual([2]);
  });

  it('chi arriva a 2 punti vince la partita', () => {
    const s = playing([0, 0, 0, 5], 0, [1, 0], 2);
    const n = applySleepMove(s, { pos: 3, steps: 1 });
    expect(n.over).toBe(true);
    expect(n.winner).toBe(0);
    expect(n.sleep!.rounds!.pts).toEqual([2, 0]);
  });

  it('il modello compatto del bot genera esattamente le mosse del motore', () => {
    const rng = createRng(5);
    let checked = 0;
    for (let k = 0; k < 60; k++) {
      let s = game(4 + (k % 3), (k % 2) as 0 | 1);
      let guard = 0;
      while (!s.over && guard++ < 400) {
        const a = sleepMoves(s).map(key).sort();
        const b = spezzaCompactMoves(s).map(key).sort();
        expect(b).toEqual(a);
        checked++;
        const ms = sleepMoves(s);
        s = applySleepMove(s, ms[Math.floor(rng.next() * ms.length)]);
      }
    }
    expect(checked).toBeGreaterThan(2000);
  });

  it('gli stati raggiungibili in un giro a 4 teste sono quelli del laboratorio (42.933)', () => {
    // laboratorio C++ (variant.cpp, flag 19649): 42.936; la differenza viene dal laboratorio, dove chi resta senza mosse perde invece di saltare il turno
    const start = game(4, 0, 1);
    const k = (s: IState) => `${s.o.join('')}|${inOpening(s) ? 1 : 0}|${[...(s.sleep!.seals ?? [])].sort().join(',')}|${s.sleep!.hot ?? -1}`;
    const seen = new Set<string>([k(start)]);
    const stack = [start];
    while (stack.length) {
      const s = stack.pop()!;
      for (const m of sleepMoves(s)) {
        const t = applySleepMove(s, m);
        if (t.over) continue;
        const kk = k(t);
        if (!seen.has(kk)) {
          seen.add(kk);
          stack.push(t);
        }
      }
    }
    expect(seen.size).toBe(42_933);
  }, 60_000);

  it('i bot giocano partite complete con mosse legali e usano anche Spezza', () => {
    const rng = createRng(17);
    let splits = 0;
    for (let k = 0; k < 8; k++) {
      let s = game(4 + (k % 2), (k % 2) as 0 | 1);
      let guard = 0;
      while (!s.over && guard++ < 800) {
        const m = botSleepMove(s, k % 4, () => rng.next());
        expect(sleepMoves(s).some((x) => key(x) === key(m))).toBe(true);
        if (m.steps === -3) splits++;
        s = applySleepMove(s, m);
      }
      expect(s.over).toBe(true);
      expect(Math.max(...s.sleep!.rounds!.pts)).toBe(2);
    }
    expect(splits).toBeGreaterThan(0);
  }, 120_000);

  it('effetti degli allineamenti: partono per ogni collegamento che compare ai bordi del pezzo che gira (anche con Spezza)', () => {
    const rng = createRng(3);
    let checked = 0;
    for (let k = 0; k < 120; k++) {
      let s = withSpezza(withRounds(createGameFrom([1, 1, 1, 1, 1], (k % 2) as 0 | 1), undefined, undefined, false));
      let guard = 0;
      while (!s.over && guard++ < 600) {
        const all = sleepMoves(s);
        const m = all[Math.floor(rng.next() * all.length)];
        const g = m.steps === -3 ? splitInfo(s, m.pos) : inOpening(s) ? { lo: m.pos, hi: m.pos } : groupAt(s, m.pos);
        const lb = stateLocks(s);
        const n = applySleepMove(s, m);
        const ev = n.log.at(-1)!;
        if (g && ev.lapWin === undefined && !n.over) {
          const la = stateLocks(n);
          expect(ev.gluedBelow).toBe(la[g.lo] && !lb[g.lo]);
          expect(ev.gluedAbove).toBe(g.hi + 1 < la.length && la[g.hi + 1] && !lb[g.hi + 1]);
          checked++;
        }
        s = n;
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 120_000);
});
