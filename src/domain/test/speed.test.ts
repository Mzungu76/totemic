import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canSleep, groupAt, isLaps, isSpeed, rotationFinishes, sleepMoves, stateLocks, withSpeed } from '../interlock/sleep';
import { lapsMoveValue, lapsMoves, lapsSolve, progressOfState } from '../interlock/laps';
import { createRng } from '../model/rng';

const game = (n: number, starter: 0 | 1 = 0): IState => withSpeed(createGameFrom(Array.from({ length: n }, () => 1), starter));
/** Partita Speed con un avanzamento dato (0..12 per testa). */
const at = (c: number[]): IState => {
  const g = game(c.length);
  return { ...g, o: c.map((x) => x % 6), turn: 5, sleep: { ...g.sleep!, laps: c.map((x) => Math.floor(x / 6)) } };
};

describe('Speed: regole', () => {
  it('parte come i Due giri: totem allineato sul Fuoco, apertura a teste singole fino a 5 scatti, niente effetti', () => {
    const g = game(4);
    expect(isSpeed(g)).toBe(true);
    expect(isLaps(g)).toBe(true);
    expect(progressOfState(g)).toEqual([0, 0, 0, 0]);
    expect(canSleep({ ...g, turn: 3 })).toBe(false);
    expect(sleepMoves(g)).toHaveLength(20);
  });

  it('nel primo giro ogni testa, sola o in blocco, si ferma davanti al Fuoco', () => {
    const s = at([2, 4, 4, 1]);
    expect(groupAt(s, 0)!.max).toBe(2); // la base sola (2) si ferma al Fuoco: non lo supera
    expect(groupAt(s, 3)!.max).toBe(3); // la testa in cima (1) si ferma allineandosi al blocco sotto, che sta davanti (4)
    const blk = groupAt(s, 1)!;
    expect(blk.members).toEqual([1, 2]);
    expect(blk.max).toBe(2); // il blocco a 4 si ferma a 6
    const n = applySleepMove(s, { pos: 1, steps: 2 });
    expect(progressOfState(n)).toEqual([2, 6, 6, 1]);
    // davanti al Fuoco il blocco si scioglie: ogni testa riparte da sola, subito
    expect(groupAt(n, 1)!.members).toEqual([1]);
    expect(groupAt(n, 2)!.members).toEqual([2]);
    expect(stateLocks(n)).toEqual([false, false, false, false]);
  });

  it('nessun limite di scatti: dal Fuoco una testa fa tutto il secondo giro in una mossa', () => {
    const s = at([1, 6, 2, 3]);
    expect(groupAt(s, 1)!.max).toBe(6);
    const n = applySleepMove(s, { pos: 1, steps: 6 });
    expect(progressOfState(n)).toEqual([1, 12, 2, 3]);
    expect(n.o[1]).toBe(0);
  });

  it('nel secondo giro la rotazione si ferma al primo allineamento con un vicino davanti', () => {
    const s = at([7, 10, 12, 12]);
    expect(groupAt(s, 0)!.max).toBe(3); // la base si ferma alla testa sopra (10)
    const n = applySleepMove(s, { pos: 0, steps: 3 });
    expect(stateLocks(n)).toEqual([false, true, false, true]); // base e seconda testa allineate a 10; le due in cima arrivate (12)
    expect(n.log.at(-1)!.gluedAbove).toBe(true);
    expect(rotationFinishes(n, 0, 2)).toBe(true);
  });

  it('le partite casuali finiscono sempre con tutte le teste a 12', () => {
    const rng = createRng(11);
    for (const n of [4, 5, 6]) {
      for (let k = 0; k < 30; k++) {
        let s = game(n, (k % 2) as 0 | 1);
        let guard = 0;
        while (!s.over && guard++ < 400) {
          const ms = sleepMoves(s);
          expect(ms.length).toBeGreaterThan(0);
          s = applySleepMove(s, ms[Math.floor(rng.next() * ms.length)]);
        }
        expect(progressOfState(s)).toEqual(Array.from({ length: n }, () => 12));
      }
    }
  });
});

describe('Speed: valori esatti (confronto con il motore indipendente dell’analisi)', () => {
  const expected: Record<number, { win: boolean; plies: number; winning: string[] }> = {
    4: { win: false, plies: 40, winning: [] },
    5: { win: true, plies: 43, winning: ['0:5', '1:5', '2:5', '3:5', '4:5'] },
    6: { win: true, plies: 61, winning: ['1:1', '4:1'] },
  };
  for (const [nStr, exp] of Object.entries(expected)) {
    const n = Number(nStr);
    it(`${n} teste: ${exp.win ? 'vince chi inizia' : 'vince il secondo'} in ${exp.plies} mezzi turni`, () => {
      const c = Array.from({ length: n }, () => 0);
      expect(lapsSolve(c, true)).toEqual({ win: exp.win, plies: exp.plies });
      const win = lapsMoves(c, true).filter((m) => lapsMoveValue(c, m, true).win).map((m) => `${m.pos}:${m.steps}`);
      expect(win.sort()).toEqual([...exp.winning].sort());
    }, 120_000);
  }
});

describe('Speed: bot', () => {
  it('i bot di ogni livello giocano partite complete senza mosse illegali', () => {
    const rng = createRng(5);
    for (let k = 0; k < 8; k++) {
      let s = game(4 + (k % 2), (k % 2) as 0 | 1);
      while (!s.over) {
        const m = botSleepMove(s, k % 4, () => rng.next());
        expect(sleepMoves(s).some((x) => x.pos === m.pos && x.steps === m.steps)).toBe(true);
        s = applySleepMove(s, m);
      }
      expect(progressOfState(s).every((x) => x === 12)).toBe(true);
    }
  });
});
