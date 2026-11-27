import { describe, expect, it } from 'vitest';
import { createGameFrom, isValidStart, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, fireBlocked, sleepMaxSteps, sleepMoves, sleepStartResult, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], fireLast = true, current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current), fireLast), turn });

describe('Il Fuoco per ultimo (variante di prova)', () => {
  it('la base non può fermarsi sul Fuoco se le altre teste non sono allineate', () => {
    // base a 4: con 2 scatti guarderebbe il Fuoco; sopra c'è il Bisonte a 1 (3 scatti per allinearsi a lui)
    const o = [4, 1, 3, 5, 2, 0];
    expect(sleepMaxSteps(game(o, false), 0)).toBe(2);
    expect(sleepMaxSteps(game(o), 0)).toBe(1);
    expect(fireBlocked(game(o), 0)).toBe(true);
    expect(sleepMoves(game(o)).some((m) => m.pos === 0 && m.steps === 2)).toBe(false);
    expect(() => applySleepMove(game(o), { pos: 0, steps: 2 })).toThrow();
    // gli altri gruppi non cambiano
    expect(sleepMaxSteps(game(o), 3)).toBe(sleepMaxSteps(game(o, false), 3));
  });

  it('la mossa che fa Makoka porta la base sul Fuoco ed è permessa', () => {
    const g = game([4, 4, 4, 4, 4, 4]);
    expect(sleepMaxSteps(g, 0)).toBe(2);
    const n = applySleepMove(g, { pos: 0, steps: 2 });
    expect(n.over).toBe(true);
    expect(n.winner).toBe(0);
  });

  it('la variante resta nello stato dopo rotazioni e sonni', () => {
    let g = game([4, 1, 3, 5, 2, 0]);
    g = applySleepMove(g, { pos: 2, steps: 0 });
    expect(g.sleep!.fireLast).toBe(true);
    g = applySleepMove(g, sleepMoves(g)[0]);
    expect(g.sleep!.fireLast).toBe(true);
  });

  it('se l’unica mossa porterebbe la base sul Fuoco, è permessa', () => {
    // dorme l'Aquila (in cima) e sotto è tutto un gruppo a un passo dal Fuoco: nessun'altra mossa
    let g = game([5, 5, 5, 5, 5, 2], true, 1, 3);
    g = { ...g, sleep: { ...g.sleep!, sleeper: 5, left: 1, used: [true, true], slept: [5] } };
    const moves = sleepMoves(g);
    expect(moves).toEqual([{ pos: 0, steps: 1 }]);
    expect(applySleepMove(g, moves[0]).o.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
  });

  it('il bot rispetta la regola a ogni livello', () => {
    for (let level = 0; level < 4; level++) {
      const rng = createRng(7 + level);
      let g = game([4, 1, 3, 5, 2, 0], true, 0, 0);
      for (let k = 0; k < 80 && !g.over; k++) {
        const m = botSleepMove(g, level, () => rng.next());
        expect(sleepMoves(g)).toContainEqual(m);
        g = applySleepMove(g, m);
      }
      expect(g.over).toBe(true);
    }
  });

  it('cambia l’esito di alcune partenze rispetto al gioco base (totem da 4)', () => {
    const starts: number[][] = [];
    for (let c = 0; c < 6 ** 4; c++) {
      const o = [c % 6, Math.floor(c / 6) % 6, Math.floor(c / 36) % 6, Math.floor(c / 216) % 6];
      if (isValidStart(o)) starts.push(o);
    }
    const changed = starts.filter((o) => sleepStartResult(o).win !== sleepStartResult(o, true).win).length;
    expect(changed).toBeGreaterThan(starts.length * 0.2);
  });
});
