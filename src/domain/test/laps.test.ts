import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canChase, canRage, canSleep, groupAt, isLaps, rotationFinishes, sleepMoves, stateLocks, withLaps } from '../interlock/sleep';
import { lapsGroups, lapsMoveValue, lapsMoves, lapsSolve, progressOfState } from '../interlock/laps';
import { createRng } from '../model/rng';

const game = (n: number, starter: 0 | 1 = 0): IState => withLaps(createGameFrom(Array.from({ length: n }, () => 1), starter));
/** Stato a partita iniziata con un avanzamento dato (0..12 per testa). */
const at = (c: number[], turn = 5): IState => {
  const g = game(c.length);
  return { ...g, o: c.map((x) => x % 6), turn, sleep: { ...g.sleep!, laps: c.map((x) => Math.floor(x / 6)) } };
};

describe('Due giri: partenza e apertura', () => {
  it('il totem parte allineato sul Fuoco, al primo giro, senza effetti', () => {
    const g = game(5);
    expect(isLaps(g)).toBe(true);
    expect(g.o).toEqual([0, 0, 0, 0, 0]);
    expect(progressOfState(g)).toEqual([0, 0, 0, 0, 0]);
    expect(canSleep({ ...g, turn: 3 })).toBe(false);
    expect(canRage({ ...g, turn: 3 })).toBe(false);
    expect(canChase({ ...g, turn: 3 })).toBe(false);
    expect(sleepMoves({ ...g, turn: 3 }).every((m) => m.steps > 0)).toBe(true);
  });

  it('in apertura si gira una testa sola, di 1–5 scatti, senza superare il Fuoco; la prima mossa è libera', () => {
    const g = game(4);
    const ms = sleepMoves(g);
    expect(ms).toHaveLength(4 * 5);
    const n = applySleepMove(g, { pos: 2, steps: 3 });
    expect(progressOfState(n)).toEqual([0, 0, 3, 0]);
    // la stessa testa può muoversi ancora, ma non oltre il Fuoco (al massimo fino a 5)
    expect(groupAt(n, 2)!.max).toBe(2);
    expect(() => applySleepMove(n, { pos: 2, steps: 3 })).toThrow();
    // in apertura nessun collegamento, anche se due teste hanno lo stesso avanzamento
    const m = applySleepMove(applySleepMove(n, { pos: 3, steps: 3 }), { pos: 0, steps: 1 });
    expect(groupAt(m, 2)!.members).toEqual([2]);
    expect(stateLocks(m)).toEqual([false, false, false, false]);
  });

  it("l'apertura finisce quando tutte le teste hanno lasciato il Fuoco: da lì valgono i gruppi", () => {
    const s = at([1, 3, 3, 5]);
    expect(groupAt(s, 1)!.members).toEqual([1, 2]);
    expect(stateLocks(s)).toEqual([false, false, true, false]);
  });
});

describe('Due giri: regole del gioco', () => {
  it('la base si ferma davanti al Fuoco a fine primo giro e può ripartire', () => {
    const s = at([4, 9, 10, 11]);
    expect(groupAt(s, 0)!.max).toBe(2); // fino a 6, il Fuoco
    const n = applySleepMove(s, { pos: 0, steps: 2 });
    expect(progressOfState(n)).toEqual([6, 9, 10, 11]);
    expect(n.log.at(-1)!.gluedBelow).toBe(true);
    expect(groupAt(n, 0)!.max).toBe(3); // riparte: fino alla testa sopra (9)
  });

  it('stesso orientamento ma giro diverso: non sono allineate', () => {
    const s = at([2, 8, 10, 11]); // 2 e 8 hanno lo stesso orientamento (2) ma giri diversi
    expect(groupAt(s, 0)!.members).toEqual([0]);
    expect(stateLocks(s)[1]).toBe(false);
  });

  it('una testa si allinea solo a un vicino che le sta davanti', () => {
    const s = at([7, 4, 9, 11]);
    const g = groupAt(s, 1)!;
    expect(g.below).toBe(3); // la testa sotto (7) sta davanti: 3 scatti
    expect(g.above).toBe(5); // la testa sopra (9) sta davanti: 5 scatti
    expect(g.max).toBe(3);
    const top = groupAt(s, 3)!; // la cima (11): sotto c'è 9, che sta dietro; si ferma all'arrivo
    expect(top.below).toBe(Infinity);
    expect(top.max).toBe(1);
  });

  it("le teste arrivate (12) non si muovono più; vince chi porta all'arrivo l'ultima", () => {
    const s = at([12, 12, 12, 9]);
    expect(groupAt(s, 0)!.anchored).toBe(true);
    expect(groupAt(s, 0)!.max).toBe(0);
    expect(rotationFinishes(s, 3, 3)).toBe(true);
    const n = applySleepMove(s, { pos: 3, steps: 3 });
    expect(n.over).toBe(true);
    expect(n.winner).toBe(s.current);
    expect(n.o).toEqual([0, 0, 0, 0]);
    expect(n.sleep!.laps).toEqual([2, 2, 2, 2]);
  });

  it('a partita in corso, tutte le teste a 0 di orientamento non vuol dire Makoka', () => {
    const s = at([6, 6, 6, 6]); // tutti a fine primo giro: un solo gruppo, al secondo giro
    expect(s.o).toEqual([0, 0, 0, 0]);
    expect(lapsGroups(progressOfState(s))).toHaveLength(1);
    expect(rotationFinishes(s, 0, 5)).toBe(false);
    expect(sleepMoves(s).map((m) => m.steps)).toEqual([1, 2, 3, 4, 5]);
  });

  it('esiste sempre una mossa finché la partita non è finita (partite casuali)', () => {
    const rng = createRng(7);
    for (const n of [3, 4, 5, 6]) {
      for (let k = 0; k < 40; k++) {
        let s = game(n, (k % 2) as 0 | 1);
        let guard = 0;
        while (!s.over && guard++ < 400) {
          const ms = sleepMoves(s);
          expect(ms.length).toBeGreaterThan(0);
          s = applySleepMove(s, ms[Math.floor(rng.next() * ms.length)]);
        }
        expect(s.over).toBe(true);
      }
    }
  });
});

describe('Due giri: valori esatti (confronto con il motore indipendente dell’analisi)', () => {
  // dal totem allineato, prima mossa libera: chi inizia vince sempre con gioco perfetto, con poche prime mosse vincenti
  const expected: Record<number, { plies: number; winning: string[] }> = {
    3: { plies: 29, winning: ['1:2'] },
    4: { plies: 33, winning: ['1:5', '2:5', '3:5'] },
    5: { plies: 51, winning: ['1:1'] },
  };
  for (const [nStr, exp] of Object.entries(expected)) {
    const n = Number(nStr);
    it(`${n} teste: vince chi inizia in ${exp.plies} mezzi turni; mosse iniziali vincenti ${exp.winning.join(', ')}`, () => {
      const c = Array.from({ length: n }, () => 0);
      const v = lapsSolve(c);
      expect(v).toEqual({ win: true, plies: exp.plies });
      const win = lapsMoves(c).filter((m) => lapsMoveValue(c, m).win).map((m) => `${m.pos}:${m.steps}`);
      expect(win.sort()).toEqual([...exp.winning].sort());
      expect(lapsMoves(c)).toHaveLength(5 * n);
    });
  }
});

describe('Due giri: bot', () => {
  it('ogni livello gioca mosse legali e il Maestro (senza svista) gioca la mossa vincente dalla partenza', () => {
    const rng = createRng(3);
    const g = game(4);
    for (let level = 0; level <= 3; level++) {
      const m = botSleepMove({ ...g, turn: 1 }, level, () => rng.next());
      expect(sleepMoves(g).some((x) => x.pos === m.pos && x.steps === m.steps)).toBe(true);
    }
    // alla prima mossa (turn 0) il Maestro non ha svista
    const m = botSleepMove(g, 3, () => 0.5);
    expect(['1:5', '2:5', '3:5']).toContain(`${m.pos}:${m.steps}`);
  });

  it('i bot chiudono il totem se possono', () => {
    const s = at([12, 12, 10, 10]);
    for (let level = 0; level <= 3; level++) {
      const m = botSleepMove(s, level, () => 0.99);
      expect(rotationFinishes(s, m.pos, m.steps)).toBe(true);
    }
  });
});
