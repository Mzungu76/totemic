import { describe, expect, it } from 'vitest';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canFear, canRage, canSleep, groupAt, inOpening, isRounds, isSpezza, sealedJoints, sleepMoves, splitInfo, stateLocks, withRounds } from '../interlock/sleep';
import { spezzaCompactMoves } from '../interlock/spezzaBot';
import { createRng } from '../model/rng';

const game = (n: number, starter: 0 | 1 = 0, target = 2): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), target);
/** Giro in corso, apertura finita, con questi orientamenti e sigilli. */
const playing = (o: number[], current: 0 | 1 = 0, pts: [number, number] = [0, 0], lap = 1, seals: number[] = []): IState => {
  const g = game(o.length, current);
  return { ...g, o, turn: 9, sleep: { ...g.sleep!, open: o.map(() => 1), seals, rounds: { pts, lap } } };
};
const key = (m: IMove) => `${m.pos},${m.steps},${m.to ?? ''}`;

describe('Tre giri con Spezza e Sigilla', () => {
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

  it('gli stati raggiungibili in un giro a 4 teste sono quelli del laboratorio (21.391)', () => {
    const start = game(4, 0, 1);
    const k = (s: IState) => `${s.o.join('')}|${inOpening(s) ? 1 : 0}|${[...(s.sleep!.seals ?? [])].sort().join(',')}`;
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
    expect(seen.size).toBe(21_391);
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
      let s = withRounds(createGameFrom([1, 1, 1, 1, 1], (k % 2) as 0 | 1));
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
