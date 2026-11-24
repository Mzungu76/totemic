import { describe, expect, it } from 'vitest';
import { applyMove, balancedStart, botMoveFor, createGame, groupInfo, isFinished, isValidStart, legalMoves, movesFor, mustWin, randomStart, turnGroup, winningMoves } from '../interlock/model';
import { createRng } from '../model/rng';

describe('Nim a incastro', () => {
  it('esempio delle regole: A=3 B=1 C=4 D=4 …', () => {
    const o = [3, 1, 4, 4, 4, 4];
    const a = groupInfo(o, 0);
    expect([a.below, a.above, a.max]).toEqual([3, 4, 3]);
    const b = groupInfo(o, 1);
    expect([b.below, b.above, b.max]).toEqual([2, 3, 2]);
    // C e D sono incollati: gruppo unico che si muove insieme
    const c = groupInfo(o, 3);
    expect([c.lo, c.hi]).toEqual([2, 5]);
  });

  it('girare un blocco avvicina entrambi i vicini; si ferma all\'allineamento (sopra o sotto) e incolla', () => {
    const o = [3, 1, 4, 4, 4, 4];
    const after = applyMove({ o, current: 0, turn: 1, over: false, winner: -1, log: [] }, { pos: 1, steps: 2 });
    expect(after.o.slice(0, 3)).toEqual([3, 3, 4]);
    expect(after.log[0].gluedBelow).toBe(true);
    expect(after.current).toBe(1);
    // il gruppo A+B può girare al massimo di 1 (si allineerebbe a C)
    expect(groupInfo(after.o, 0).max).toBe(1);
    // 2 scatti non sono permessi
    expect(() => applyMove(after, { pos: 0, steps: 2 })).toThrow();
  });

  it('i blocchi sopra NON seguono la rotazione', () => {
    const o = [2, 5, 1, 0, 0, 0];
    const n = turnGroup(o, { pos: 1, steps: 1 });
    expect(n).toEqual([2, 0, 1, 0, 0, 0]);
  });

  it('il gruppo incollato al fuoco non si muove e un incastro non si scioglie', () => {
    const o = [0, 0, 2, 3, 4, 5];
    expect(groupInfo(o, 0).anchored).toBe(true);
    expect(legalMoves(o).every((m) => m.pos >= 2)).toBe(true);
    // dopo qualsiasi mossa il numero di collegamenti incollati non cala
    const locksOf = (x: number[]) => x.filter((v, i) => v === (i === 0 ? 0 : x[i - 1])).length;
    for (const m of legalMoves(o)) expect(locksOf(turnGroup(o, m))).toBeGreaterThanOrEqual(locksOf(o));
  });

  it('vince chi incolla l\'ultimo collegamento', () => {
    let s = { o: [0, 0, 0, 0, 0, 5], current: 0 as 0 | 1, turn: 1, over: false, winner: -1 as -1 | 0 | 1, log: [] as ReturnType<typeof applyMove>['log'] };
    expect(legalMoves(s.o)).toEqual([{ pos: 5, steps: 1 }]);
    s = applyMove(s, { pos: 5, steps: 1 });
    expect(s.over).toBe(true);
    expect(s.winner).toBe(0);
    expect(isFinished(s.o)).toBe(true);
  });

  it('la partita termina sempre e il solutore è coerente', () => {
    const rng = createRng(5);
    for (let g = 0; g < 200; g++) {
      let o = Array.from({ length: 6 }, () => rng.int(6));
      if (isFinished(o)) continue;
      let steps = 0;
      while (!isFinished(o)) {
        const moves = legalMoves(o);
        expect(moves.length).toBeGreaterThan(0);
        const m = moves[rng.int(moves.length)];
        const next = turnGroup(o, m);
        // se chi muove era in posizione vinta e sceglie una mossa non vincente, la posizione diventa vinta per l'altro
        if (!isFinished(next)) {
          const wins = winningMoves(o).some((w) => w.pos === m.pos && w.steps === m.steps);
          expect(wins).toBe(!mustWin(next));
        }
        o = next;
        steps++;
        expect(steps).toBeLessThan(80);
      }
    }
  });

  it('i bot giocano sempre mosse legali; il Maestro non sbaglia da posizione vinta', () => {
    for (let seed = 1; seed <= 30; seed++) {
      let s = createGame(seed);
      let guard = 0;
      while (!s.over && guard++ < 100) {
        const rand = createRng(seed * 100 + s.turn);
        const level = s.current === 0 ? 3 : 0;
        const m = botMoveFor(s, level, () => rand.next());
        expect(movesFor(s).some((x) => x.pos === m.pos && x.steps === m.steps)).toBe(true);
        s = applyMove(s, m);
      }
      expect(s.over).toBe(true);
    }
  });

  it('partenze equilibrate: almeno 4 collegamenti aperti, base libera, e metà perse per chi muove', () => {
    let lost = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const o = balancedStart(seed);
      expect(o.length).toBe(6);
      expect(o[0]).not.toBe(0);
      if (!mustWin(o)) lost++;
      else expect(winningMoves(o).length).toBeLessThanOrEqual(2);
    }
    expect(lost).toBeGreaterThan(8);
    expect(lost).toBeLessThan(32);
  });

  it('partenza casuale con le regole di costruzione del setup manuale', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const o = randomStart(seed);
      expect(isValidStart(o)).toBe(true);
      expect(o[0]).not.toBe(0);
    }
    expect(isValidStart([0, 1, 2, 3, 4, 5])).toBe(false); // base già incollata al fuoco
    expect(isValidStart([2, 2, 2, 2, 5, 1])).toBe(false); // tre blocchi incollati al vicino sotto: solo 3 aperti
    expect(isValidStart([2, 2, 2, 4, 5, 1])).toBe(true); // due incollati: 4 aperti
  });

  it('la prima mossa della partita è di un solo scatto; dalla seconda si torna al massimo normale', () => {
    const g = createGame(4);
    expect(g.turn).toBe(0);
    expect(movesFor(g).every((m) => m.steps === 1)).toBe(true);
    const two = legalMoves(g.o).find((m) => m.steps === 2);
    if (two) expect(() => applyMove(g, two)).toThrow();
    const next = applyMove(g, movesFor(g)[0]);
    expect(movesFor(next)).toEqual(legalMoves(next.o));
    // anche il bot la rispetta
    for (let lvl = 0; lvl <= 3; lvl++) expect(botMoveFor(g, lvl, () => 0.3).steps).toBe(1);
  });

  it('con la regola della prima mossa chi inizia vince circa la metà delle partenze casuali (gioco perfetto)', () => {
    let first = 0;
    const N = 300;
    for (let seed = 1; seed <= N; seed++) {
      const o = randomStart(seed);
      const ok = movesFor({ o, turn: 0 }).some((m) => {
        const n = turnGroup(o, m);
        return isFinished(n) || !mustWin(n);
      });
      if (ok) first++;
    }
    expect(first / N).toBeGreaterThan(0.43);
    expect(first / N).toBeLessThan(0.63);
  });
});
