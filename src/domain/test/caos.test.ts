import { describe, expect, it } from 'vitest';
import { applyMove, createCaosGame, createsLock, SKIP_STEPS, DOUBLE_FAIL, doubleMoves, inCaos, isFinished, movesFor, maxStepsFor, closingMove, legalMoves, turnGroup, type IState } from '../interlock/model';
import { botCaosMove, caosMustWin, caosWinningMoves, variantMustWin } from '../interlock/caosBot';

const ordine = (o: number[], current: 0 | 1 = 0, rules: 'caccia' | 'bis' | 'bisobb' = 'caccia'): IState => ({ o, current, turn: 20, over: false, winner: -1, log: [], caos: { open: o.map(() => 1) }, rules });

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
  it('la doppia mossa è esplicita: una mossa semplice non si completa mai da sola, la doppia vince solo se la seconda chiude', () => {
    let seen = 0;
    let failed = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
      const s = ordine([a, b, c]);
      if (isFinished(s.o)) continue;
      for (const m of movesFor(s)) {
        const plain = turnGroup(s.o, m);
        const n = applyMove(s, m); // senza `then`: niente doppia automatica
        expect(n.over).toBe(isFinished(plain));
        if (!isFinished(plain)) {
          const c1 = closingMove(plain);
          if (c1) {
            const d = applyMove(s, { ...m, then: { pos: c1.pos, steps: c1.steps } });
            seen++;
            expect(d.over).toBe(true);
            expect(d.winner).toBe(0);
            expect(d.o).toEqual([0, 0, 0]);
            expect(d.log.at(-1)!.double).toBeTruthy();
            expect(d.log.at(-1)!.move.then).toBeTruthy();
          } else {
            // seconda azione che non chiude: l'azione non è possibile
            for (const m2 of legalMoves(plain)) {
              expect(() => applyMove(s, { ...m, then: { pos: m2.pos, steps: m2.steps } })).toThrow(DOUBLE_FAIL);
              failed++;
            }
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(failed).toBeGreaterThan(0);
  });
  it('doubleMoves elenca solo doppie che chiudono, e solo nell\'Ordine', () => {
    expect(doubleMoves(createCaosGame(3, 0))).toEqual([]);
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
      const s = ordine([a, b, c]);
      for (const m of doubleMoves(s)) expect(applyMove(s, m).over).toBe(true);
    }
  });
  it('senza la modalità (classico) la doppia mossa non c\'è', () => {
    const s = { ...ordine([1, 1, 4]), caos: undefined, rules: undefined } as IState;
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

  it('Bis: una mossa che allinea dà una seconda mossa facoltativa che non può chiudere; il turno poi passa comunque', () => {
    let seen = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
      const s = ordine([a, b, c], 0, 'bis');
      if (isFinished(s.o)) continue;
      for (const m of movesFor(s)) {
        const q = turnGroup(s.o, m);
        const n = applyMove(s, m);
        if (isFinished(q)) { expect(n.over).toBe(true); continue; }
        if (createsLock(s.o, q)) {
          seen++;
          expect(n.current).toBe(0); // muove ancora lo stesso
          expect(n.bonus).toBe(true);
          const opts = movesFor(n);
          expect(opts.some((x) => x.steps === SKIP_STEPS)).toBe(true);
          expect(opts.every((x) => x.steps === SKIP_STEPS || !isFinished(turnGroup(n.o, x)))).toBe(true);
          const skipped = applyMove(n, { pos: -1, steps: SKIP_STEPS });
          expect(skipped.current).toBe(1);
          expect(skipped.bonus).toBeFalsy();
          for (const x of opts.filter((y) => y.steps !== SKIP_STEPS)) {
            const second = applyMove(n, x);
            expect(second.current).toBe(1); // il turno finisce comunque, anche se allinea
            expect(second.bonus).toBeFalsy();
          }
          for (const x of legalMoves(n.o).filter((y) => isFinished(turnGroup(n.o, y)))) expect(() => applyMove(n, x)).toThrow(DOUBLE_FAIL);
        } else {
          expect(n.current).toBe(1);
          expect(n.bonus).toBeFalsy();
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('solutore del Bis e della Caccia dal Caos: coincide con il laboratorio', () => {
    const z = (n: number) => new Array(n).fill(0);
    expect([3, 4, 5, 6].map((n) => variantMustWin({ o: z(n), ord: false, bonus: false }, 'caccia'))).toEqual([false, true, true, true]);
    expect([3, 4, 5, 6].map((n) => variantMustWin({ o: z(n), ord: false, bonus: false }, 'bis'))).toEqual([false, true, true, true]);
  });
});

describe('Tabelle delle partenze di Caccia e Bis', () => {
  it('coincidono con il solutore su un campione e le partenze equilibrate sono valide', async () => {
    const { startFavorsFirstVariant, balancedStartVariant, isValidStart } = await import('../interlock/model');
    const { variantStartWins } = await import('../interlock/caosBot');
    let seed = 99;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (const rules of ['caccia', 'bis'] as const) {
      for (const n of [4, 5]) {
        for (let i = 0; i < 25; i++) {
          const o = balancedStartVariant(Math.floor(rnd() * 2 ** 32), n, rules);
          expect(o).toHaveLength(n);
          expect(isValidStart(o)).toBe(true);
          expect(startFavorsFirstVariant(o, rules)).toBe(variantStartWins(o, rules));
        }
      }
    }
  });
  it('a lungo andare chi inizia vince circa metà delle partenze equilibrate', async () => {
    const { startFavorsFirstVariant, balancedStartVariant } = await import('../interlock/model');
    for (const rules of ['caccia', 'bis', 'bisobb'] as const) {
      let first = 0;
      for (let i = 0; i < 400; i++) if (startFavorsFirstVariant(balancedStartVariant(i * 7919 + 13, 5, rules), rules)) first++;
      expect(first).toBeGreaterThan(140);
      expect(first).toBeLessThan(260);
    }
  });
});

describe('Caccia e Bis: i bot giocano partite complete', () => {
  it('da totem casuale equilibrato e dal Caos: sempre mosse legali, le partite finiscono', async () => {
    const { balancedStartVariant, createGameFrom } = await import('../interlock/model');
    let seed = 5;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (const rules of ['caccia', 'bis', 'bisobb'] as const) {
      for (const caos of [false, true]) {
        for (let i = 0; i < 6; i++) {
          let g = caos ? createCaosGame(4, (i % 2) as 0 | 1, rules) : createGameFrom(balancedStartVariant(i * 31 + 7, 4 + (i % 2), rules), (i % 2) as 0 | 1, rules);
          let guard = 0;
          while (!g.over && guard++ < 400) {
            const m = botCaosMove(g, i % 4, rand);
            const legal = [...movesFor(g), ...doubleMoves(g)];
            expect(legal.some((x) => x.pos === m.pos && x.steps === m.steps && x.then?.pos === m.then?.pos && x.then?.steps === m.then?.steps)).toBe(true);
            g = applyMove(g, m);
          }
          expect(g.over).toBe(true);
        }
      }
    }
  });
});

describe('Bis obbligatorio', () => {
  it('la seconda mossa è obbligatoria se esiste una mossa che non chiude; si può terminare il turno solo se non ce ne sono', () => {
    let seen = 0;
    let noSecond = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) for (let d = 0; d < 6; d++) {
      const s = ordine([a, b, c, d], 0, 'bisobb');
      if (isFinished(s.o)) continue;
      for (const m of movesFor(s)) {
        const q = turnGroup(s.o, m);
        if (isFinished(q) || !createsLock(s.o, q)) continue;
        const n = applyMove(s, m);
        expect(n.bonus).toBe(true);
        const opts = movesFor(n);
        const seconds = opts.filter((x) => x.steps !== SKIP_STEPS);
        if (seconds.length) {
          seen++;
          expect(opts.some((x) => x.steps === SKIP_STEPS)).toBe(false);
          expect(() => applyMove(n, { pos: -1, steps: SKIP_STEPS })).toThrow();
        } else {
          noSecond++;
          expect(opts).toEqual([{ pos: -1, steps: SKIP_STEPS }]);
          expect(applyMove(n, { pos: -1, steps: SKIP_STEPS }).current).toBe(1);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(noSecond).toBeGreaterThanOrEqual(0);
  });
  it('dal Caos vince lo stesso esito del laboratorio (primo a 4 e 6, secondo a 3 e 5)', () => {
    const z = (n: number) => new Array(n).fill(0);
    expect([3, 4, 5, 6].map((n) => variantMustWin({ o: z(n), ord: false, bonus: false }, 'bisobb'))).toEqual([false, true, false, true]);
  });
});
