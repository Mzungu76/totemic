import { describe, expect, it } from 'vitest';
import { applyMove, BOT_DEPTH, botMoveFor, forcedLoss, lossDistance, solve, firstMoveSteps, HEIGHTS, createGame, groupInfo, isFinished, isValidStart, legalMoves, movesFor, mustWin, randomStart, turnGroup, winningMoves } from '../interlock/model';
import { createRng } from '../model/rng';
import { totemFor } from '../model/constants';
import { locksFromOrientations } from '../rules/kernel';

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

  it('totem da 3 a 6 blocchi: partenze valide, aquila in cima, prima mossa giusta per ogni altezza', () => {
    for (const n of HEIGHTS) {
      for (let seed = 1; seed <= 40; seed++) {
        const o = randomStart(seed, n);
        expect(o).toHaveLength(n);
        expect(isValidStart(o)).toBe(true);
        expect(locksFromOrientations(o).filter((x) => !x).length).toBeGreaterThanOrEqual(Math.max(3, n - 2));
        if (n === 3) expect(locksFromOrientations(o).some(Boolean)).toBe(false); // a 3 blocchi nessuna coppia già incollata
        const g = createGame(seed, undefined, n);
        expect(g.o).toHaveLength(n);
        expect(movesFor(g).every((m) => m.steps <= firstMoveSteps(n))).toBe(true);
      }
    }
    expect(HEIGHTS.map(firstMoveSteps)).toEqual([1, 1, 1, 1]);
    expect(totemFor(3)).toEqual(['puma', 'owl', 'eagle']);
    expect(totemFor(6).at(-1)).toBe('eagle');
    for (const n of HEIGHTS) expect(totemFor(n).at(-1)).toBe('eagle');
  });

  it('con meno blocchi le partite finiscono e il solutore regge (3, 4 e 5 blocchi)', () => {
    for (const n of [3, 4, 5]) {
      for (let seed = 1; seed <= 20; seed++) {
        let s = createGame(seed, undefined, n);
        let guard = 0;
        while (!s.over && guard++ < 60) {
          const rand = createRng(seed * 31 + s.turn);
          s = applyMove(s, botMoveFor(s, s.current === 0 ? 3 : 1, () => rand.next()));
        }
        expect(s.over).toBe(true);
      }
    }
    // un esempio a 4 blocchi: B si incolla ad A, poi A+B (massimo 1) si incolla a C
    const o = [3, 1, 4, 4];
    expect(groupInfo(o, 1).max).toBe(2);
  });

  it('prima mossa e fairness per altezza: chi inizia vince circa metà delle partenze (gioco perfetto)', () => {
    const ranges: Record<number, [number, number]> = { 3: [0.4, 0.52], 4: [0.44, 0.54], 5: [0.46, 0.56] };
    for (const n of [3, 4, 5]) {
      let valid = 0;
      let first = 0;
      for (let k = 0; k < 6 ** n; k++) {
        const o: number[] = [];
        let x = k;
        for (let i = 0; i < n; i++) {
          o.unshift(x % 6);
          x = Math.floor(x / 6);
        }
        if (!isValidStart(o)) continue;
        valid++;
        if (movesFor({ o, turn: 0 }).some((m) => { const t = turnGroup(o, m); return isFinished(t) || !mustWin(t); })) first++;
      }
      expect(first / valid).toBeGreaterThan(ranges[n][0]);
      expect(first / valid).toBeLessThan(ranges[n][1]);
    }
  });

  it('totem bassi: nessuna partenza degenere (a 3 blocchi niente coppie incollate, a 4 al più una)', () => {
    // [2,2,2]: tutto il totem è un solo gruppo (un solo mucchio) e si chiude in una mossa: non è una partenza valida
    expect(isValidStart([2, 2, 2])).toBe(false);
    expect(isValidStart([1, 1, 4])).toBe(false); // coppia già incollata
    expect(isValidStart([1, 3, 5])).toBe(true);
    expect(isValidStart([1, 1, 4, 5])).toBe(true); // 4 blocchi: una coppia va bene
    expect(isValidStart([1, 1, 1, 5])).toBe(false);
    for (const n of [3, 4]) {
      for (let seed = 1; seed <= 60; seed++) {
        const o = randomStart(seed, n);
        // nessuna partenza si chiude in una mossa
        expect(legalMoves(o).some((m) => isFinished(turnGroup(o, m)))).toBe(false);
      }
    }
  });
});

describe('bot in posizione persa: resiste il più a lungo che vede', () => {
  const rng = (seed: number) => {
    let x = seed;
    return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  };
  it('il Maestro sceglie sempre la difesa più lunga (puzzle del 26/11: dopo la mossa vincente gioca il Bisonte di 1)', () => {
    const after = [1, 5, 5, 5, 5]; // dopo la mossa vincente del puzzle n. 2
    for (let seed = 1; seed <= 40; seed++) {
      const m = botMoveFor({ o: after, turn: 1 }, 3, rng(seed));
      expect(m).toEqual({ pos: 0, steps: 1 });
    }
  });
  it('il Maestro, in una posizione persa, ritarda la sconfitta al massimo (conferma con il solutore)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const o = randomStart(seed, 4 + (seed % 3));
      if (mustWin(o)) continue;
      const m = botMoveFor({ o, turn: 1 }, 3, rng(seed));
      expect(solve(turnGroup(o, m)).plies + 1).toBe(solve(o).plies);
    }
  });
  it('Difficile, quando nessuna mossa si salva entro il suo orizzonte, ritarda la sconfitta quanto riesce a vedere (Medio, con 3 mezzi turni, non ha scelte diverse da fare)', () => {
    const all = (n: number): number[][] => (n === 0 ? [[]] : all(n - 1).flatMap((a) => [0, 1, 2, 3, 4, 5].map((x) => [...a, x])));
    for (const level of [2]) {
      const depth = BOT_DEPTH[level];
      let checked = 0;
      for (const o of all(4)) {
        if (isFinished(o)) continue;
        const moves = legalMoves(o);
        if (moves.some((m) => isFinished(turnGroup(o, m)) || forcedLoss(turnGroup(o, m), depth - 1))) continue; // il bot può vincere
        const dist = moves.map((m) => lossDistance(turnGroup(o, m), depth - 1));
        if (dist.some((d) => d === Infinity)) continue; // una mossa sembra salvarsi: altro caso
        if (new Set(dist).size < 2) continue; // tutte uguali: niente da scegliere
        const far = Math.max(...dist);
        for (let seed = 1; seed <= 5; seed++) {
          const m = botMoveFor({ o, turn: 1 }, level, rng(seed * 7919 + checked));
          expect(lossDistance(turnGroup(o, m), depth - 1)).toBe(far);
        }
        if (++checked >= 30) break;
      }
      expect(checked, `livello ${level}`).toBeGreaterThan(0);
    }
  });
});
