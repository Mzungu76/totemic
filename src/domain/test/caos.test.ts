import { describe, expect, it } from 'vitest';
import { applyMove, createCaosGame, inCaos, isFinished, movesFor, maxStepsFor, closingMove, legalMoves, turnGroup, type IState } from '../interlock/model';
import { botCaosMove, caosMustWin, caosWinningMoves } from '../interlock/caosBot';

const ordine = (o: number[], current: 0 | 1 = 0): IState => ({ o, current, turn: 20, over: false, winner: -1, log: [], caos: { open: o.map(() => 1) } });

describe('Caos e Ordine con doppia mossa di chiusura', () => {
  it('parte tutto allineato al Fuoco; in Caos ogni testa gira da sola, al massimo 5 scatti dal Fuoco', () => {
    const g = createCaosGame(4, 0);
    expect(g.o).toEqual([0, 0, 0, 0]);
    expect(inCaos(g)).toBe(true);
    expect(movesFor(g)).toHaveLength(4 * 5);
    const g1 = applyMove(g, { pos: 2, steps: 5 });
    expect(g1.o).toEqual([0, 0, 5, 0]);
    expect(maxStepsFor(g1, 2)).toBe(0); // una testa mossa non torna mai a 0°
    expect(movesFor(g1).some((m) => m.pos === 2)).toBe(false);
    expect(g1.current).toBe(1);
  });
  it('nessun incollaggio e nessun Makoka in Caos; finisce quando tutte le teste hanno lasciato il Fuoco', () => {
    let g = createCaosGame(3, 0);
    g = applyMove(g, { pos: 0, steps: 2 });
    g = applyMove(g, { pos: 1, steps: 2 }); // allineata con la prima, ma non incollata
    expect(g.over).toBe(false);
    expect(inCaos(g)).toBe(true);
    g = applyMove(g, { pos: 2, steps: 1 });
    expect(inCaos(g)).toBe(false);
    // ora è l'Ordine: le due teste a 2° sono un gruppo
    expect(legalMoves(g.o).length).toBeGreaterThan(0);
  });
  it('la doppia mossa: se dopo la mossa se ne può fare una seconda che chiude, si gioca di seguito e si vince', () => {
    let seen = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
      const s = ordine([a, b, c]);
      if (isFinished(s.o)) continue;
      for (const m of movesFor(s)) {
        const plain = turnGroup(s.o, m);
        const n = applyMove(s, m);
        if (!isFinished(plain) && closingMove(plain)) {
          seen++;
          expect(n.over).toBe(true);
          expect(n.winner).toBe(0);
          expect(n.o).toEqual([0, 0, 0]);
          expect(n.log.at(-1)!.double).toBeTruthy();
        } else if (!isFinished(plain)) {
          expect(n.over).toBe(false);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('senza la modalità (classico) la doppia mossa non c\'è', () => {
    const s = { ...ordine([1, 1, 4]), caos: undefined } as IState;
    for (const m of movesFor(s)) {
      const plain = turnGroup(s.o, m);
      if (!isFinished(plain)) expect(applyMove(s, m).over).toBe(false);
    }
  });
  it('solutore: a 3 teste vince il secondo, da 4 a 6 il primo (gioco perfetto)', () => {
    expect(caosMustWin([0, 0, 0], false)).toBe(false);
    expect(caosMustWin([0, 0, 0, 0], false)).toBe(true);
    expect(caosMustWin([0, 0, 0, 0, 0], false)).toBe(true);
  });
  it('i bot giocano sempre mosse legali e le partite finiscono; il Maestro batte il Facile', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
    let masterWins = 0;
    for (let i = 0; i < 20; i++) {
      let g = createCaosGame(4, (i % 2) as 0 | 1);
      const master = (i % 2 === 0 ? 1 : 0) as 0 | 1; // parte sempre il Facile
      let guard = 0;
      while (!g.over && guard++ < 200) {
        const legal = movesFor(g);
        const m = botCaosMove(g, g.current === master ? 3 : 0, rand);
        expect(legal.some((x) => x.pos === m.pos && x.steps === m.steps)).toBe(true);
        g = applyMove(g, m);
      }
      expect(g.over).toBe(true);
      if (g.winner === master) masterWins++;
    }
    expect(masterWins).toBeGreaterThanOrEqual(15);
  });
  it('mosse vincenti: quelle indicate portano a una posizione vinta', () => {
    const g = createCaosGame(4, 0);
    const w = caosWinningMoves(g);
    expect(w.length).toBeGreaterThan(0);
    for (const m of w) {
      const n = applyMove(g, m);
      expect(caosMustWin(n.o, !inCaos(n))).toBe(false);
    }
  });
});
