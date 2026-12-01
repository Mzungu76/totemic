import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canSleep, groupAt, isMix, rotationFinishes, sleepMoves, stateLocks, withMix } from '../interlock/sleep';
import { mixNexts, mixSolve, valueAfter } from '../interlock/mix';
import { progressOfState } from '../interlock/laps';
import { createRng } from '../model/rng';

const game = (n: number, starter: 0 | 1 = 0): IState => withMix(createGameFrom(Array.from({ length: n }, () => 1), starter));
/** Partita Mix con un avanzamento dato (0..12 per testa) e, se serve, chi ha il Sonno o chi dorme. */
const at = (c: number[], opt: { current?: 0 | 1; sleepFor?: 0 | 1; sleeper?: number } = {}): IState => {
  const g = game(c.length, opt.current ?? 0);
  const used: [boolean, boolean] = [opt.sleepFor !== 0, opt.sleepFor !== 1];
  return { ...g, o: c.map((x) => x % 6), turn: 7, sleep: { ...g.sleep!, laps: c.map((x) => Math.floor(x / 6)), used, sleeper: opt.sleeper ?? -1, left: opt.sleeper !== undefined && opt.sleeper >= 0 ? 1 : 0 } };
};

describe('Mix: regole', () => {
  it('parte come i Due giri: totem allineato, nessuno ha il Sonno', () => {
    const g = game(4);
    expect(isMix(g)).toBe(true);
    expect(progressOfState(g)).toEqual([0, 0, 0, 0]);
    expect(canSleep({ ...g, turn: 3 })).toBe(false);
    expect(sleepMoves(g)).toHaveLength(20); // apertura: una testa da sola, 1–5 scatti
  });

  it('al primo passaggio una testa sola supera il Fuoco, anche la base', () => {
    const s = at([3, 1, 2, 4]);
    expect(groupAt(s, 0)!.max).toBe(5); // la base sola non si ferma al Fuoco: fino a 8
    const n = applySleepMove(s, { pos: 0, steps: 5 });
    expect(progressOfState(n)).toEqual([8, 1, 2, 4]);
  });

  it('un blocco si ferma davanti al Fuoco e lì si scioglie', () => {
    const s = at([2, 4, 4, 9]);
    const g = groupAt(s, 1)!;
    expect(g.members).toEqual([1, 2]);
    expect(g.max).toBe(2); // si ferma a 6
    const n = applySleepMove(s, { pos: 1, steps: 2 });
    expect(progressOfState(n)).toEqual([2, 6, 6, 9]);
    // davanti al Fuoco le due teste non sono più allineate: ognuna riparte da sola e può passare
    expect(groupAt(n, 1)!.members).toEqual([1]);
    expect(groupAt(n, 2)!.members).toEqual([2]);
    expect(stateLocks(n)).toEqual([false, false, false, false]);
  });

  it("chi porta l'ultima testa sul Fuoco (o oltre) vince il Sonno", () => {
    const s = at([8, 9, 5, 10]);
    expect(applySleepMove(s, { pos: 1, steps: 1 }).sleep!.won).toBeUndefined(); // manca ancora una testa
    const n = applySleepMove(s, { pos: 2, steps: 1 }); // l'ultima testa arriva sul Fuoco: 5 → 6
    expect(n.log.at(-1)!.passWin).toBe(true);
    expect(n.sleep!.won).toBe(0);
    expect(n.sleep!.used).toEqual([false, true]);
    // il Sonno si usa al posto di una mossa, una volta sola
    const back = applySleepMove(n, sleepMoves(n).find((m) => m.steps > 0)!);
    expect(canSleep(back)).toBe(true);
    const slept = applySleepMove(back, { pos: 3, steps: 0 });
    expect(slept.sleep!.sleeper).toBe(3);
    expect(slept.sleep!.used).toEqual([true, true]);
  });

  it("l'animale che dorme divide il totem: sopra di lui nessun limite dal basso; poi si sveglia", () => {
    const s = at([9, 8, 10, 11], { sleeper: 1, current: 1 });
    expect(groupAt(s, 1)).toBeNull();
    const g = groupAt(s, 2)!;
    expect(g.below).toBe(Infinity);
    expect(g.max).toBe(1); // solo il vicino sopra (11) lo ferma
    const n = applySleepMove(s, { pos: 2, steps: 1 });
    expect(n.sleep!.sleeper).toBe(-1);
  });

  it('completare il totem mentre un animale dorme è valido: vince chi completa', () => {
    const s = at([12, 12, 12, 9], { sleeper: 0, current: 1 });
    expect(rotationFinishes(s, 3, 3)).toBe(true);
    const n = applySleepMove(s, { pos: 3, steps: 3 });
    expect(n.over).toBe(true);
    expect(n.winner).toBe(1);
  });

  it('chi non ha mosse salta il turno e chi dorme si sveglia', () => {
    // tocca a 0, che addormenta l'unica testa non arrivata: 1 non ha mosse e salta il turno
    const s = at([12, 12, 12, 10], { sleepFor: 0 });
    const n = applySleepMove(s, { pos: 3, steps: 0 });
    expect(n.current).toBe(0);
    expect(n.sleep!.sleeper).toBe(-1);
    expect(n.log.at(-1)!.skipped).toBe(1);
  });

  it('le partite casuali finiscono sempre con tutte le teste a 12', () => {
    const rng = createRng(9);
    for (const n of [4, 5, 6]) {
      for (let k = 0; k < 30; k++) {
        let s = game(n, (k % 2) as 0 | 1);
        let guard = 0;
        while (!s.over && guard++ < 500) {
          const ms = sleepMoves(s);
          expect(ms.length).toBeGreaterThan(0);
          s = applySleepMove(s, ms[Math.floor(rng.next() * ms.length)]);
        }
        expect(s.over).toBe(true);
        expect(progressOfState(s)).toEqual(Array.from({ length: n }, () => 12));
      }
    }
  });
});

describe('Mix: valori esatti (confronto con il motore indipendente dell’analisi)', () => {
  const expected: Record<number, { plies: number; winning: string[] }> = {
    4: { plies: 33, winning: ['0:2', '3:2'] },
    5: { plies: 45, winning: ['2:2'] },
  };
  for (const [nStr, exp] of Object.entries(expected)) {
    const n = Number(nStr);
    it(`${n} teste: vince chi inizia in ${exp.plies} mezzi turni; mosse iniziali vincenti ${exp.winning.join(', ')}`, () => {
      const start = { c: Array.from({ length: n }, () => 0), sl: -1, av: 0 as const };
      const nexts = mixNexts(start, true);
      expect(nexts).toHaveLength(5 * n);
      const vals = nexts.map(valueAfter);
      const win = nexts.filter((_, i) => vals[i].win).map((x) => `${x.move.pos}:${x.move.steps}`);
      expect(win.sort()).toEqual([...exp.winning].sort());
      expect(Math.min(...vals.filter((v) => v.win).map((v) => v.plies))).toBe(exp.plies);
      expect(mixSolve({ c: [7, 8, 9, 10, 11].slice(0, n), sl: -1, av: 1 }).win).toBeDefined();
    }, 60_000);
  }
});

describe('Mix: bot', () => {
  it('ogni livello gioca mosse legali; il Maestro alla prima mossa gioca una mossa vincente', () => {
    const rng = createRng(4);
    const g = game(4);
    for (let level = 0; level <= 3; level++) {
      const m = botSleepMove({ ...g, turn: 1 }, level, () => rng.next());
      expect(sleepMoves(g).some((x) => x.pos === m.pos && x.steps === m.steps)).toBe(true);
    }
    const m = botSleepMove(g, 3, () => 0.5);
    expect(['0:2', '3:2']).toContain(`${m.pos}:${m.steps}`);
  });

  it('i bot giocano partite complete senza mosse illegali', () => {
    const rng = createRng(12);
    for (let k = 0; k < 8; k++) {
      let s = game(4, (k % 2) as 0 | 1);
      while (!s.over) s = applySleepMove(s, botSleepMove(s, k % 4, () => rng.next()));
      expect(progressOfState(s)).toEqual([12, 12, 12, 12]);
    }
  });
});
