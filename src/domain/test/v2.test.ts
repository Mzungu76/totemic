import { describe, expect, it } from 'vitest';
import { createRng } from '../model/rng';
import { angrySet, applySleepMove, canCancelFear, inOpening, openTurns, sleepMoves } from '../interlock/sleep';
import { botAnyMove, createTournamentGame } from '../interlock/opening';
import { makeV2Solver, v2StateOf } from '../interlock/v2';
import type { IMove, IState } from '../interlock/model';

const mv = (m: IMove) => `${m.pos}:${m.steps}`;
/** Porta la partita fuori dal Caos con mosse casuali (senza effetti). */
function toOrdine(n: number, seed: number): IState {
  const rng = createRng(seed);
  let g = createTournamentGame(n, (seed % 2) as 0 | 1, true);
  while (inOpening(g) && !g.over) {
    const rots = sleepMoves(g).filter((m) => m.steps > 0);
    g = applySleepMove(g, rots[Math.floor(rng.next() * rots.length)]);
  }
  return g;
}

describe('versione torneo 2: regole', () => {
  it('effetti contemporanei: si può giocare un effetto con un altro in corso; la mossa mette fine al precedente', () => {
    let g = toOrdine(4, 3);
    // il giocatore di turno addormenta una testa; l'altro risponde con la Rabbia mentre quella dorme
    const zz = sleepMoves(g).find((m) => m.steps === 0)!;
    g = applySleepMove(g, zz);
    expect(g.sleep!.sleeper).toBe(zz.pos);
    const rg = sleepMoves(g).find((m) => m.steps === -1);
    expect(rg).toBeDefined();
    g = applySleepMove(g, rg!);
    expect(g.sleep!.sleeper).toBe(-1); // il sonno è finito con la mossa dell'avversario
    expect(angrySet(g).length).toBeGreaterThan(0);
  });

  it('Rabbia di gruppo: se la testa è incollata si arrabbia tutto il gruppo, che resta unito', () => {
    let found = false;
    for (let seed = 0; seed < 60 && !found; seed++) {
      let g = toOrdine(5, seed);
      // un gruppo incollato di almeno due teste
      const o = g.o;
      const i = o.findIndex((v, k) => k > 0 && o[k - 1] === v);
      if (i < 0) continue;
      const rg = sleepMoves(g).find((m) => m.steps === -1 && (m.pos === i || m.pos === i - 1));
      if (!rg) continue;
      const before = [...g.o];
      g = applySleepMove(g, rg);
      const set = angrySet(g);
      expect(set.length).toBeGreaterThanOrEqual(2);
      expect(g.o).toEqual(before); // nessuno stacco
      expect(set).toContain(i);
      expect(set).toContain(i - 1);
      found = true;
    }
    expect(found).toBe(true);
  });

  /** Totem a mano nell'Ordine (Caos già finito), con effetti disponibili. */
  const ordine = (o: number[], starter: 0 | 1 = 0): IState => {
    const g = createTournamentGame(o.length, starter, true);
    return { ...g, o: [...o], turn: 4, sleep: { ...g.sleep!, open: o.map(() => 1) } };
  };

  it("Paura: la testa ruota subito di uno scatto e solo chi l'ha impaurita può girarla, di uno scatto", () => {
    let g = ordine([1, 3, 5, 2]);
    g = applySleepMove(g, { pos: 1, steps: -2 }); // il giocatore 0 spaventa la testa 1: 3 → 4
    expect(g.o).toEqual([1, 4, 5, 2]);
    expect(g.sleep!.frightened).toEqual([{ pos: 1, owner: 0 }]);
    // l'avversario non può girarla
    expect(sleepMoves(g).some((m) => m.steps > 0 && m.pos === 1)).toBe(false);
    g = applySleepMove(g, { pos: 3, steps: 1 });
    // ora la può girare solo il giocatore 0, e solo di uno scatto
    const mine = sleepMoves(g).filter((m) => m.steps > 0 && m.pos === 1);
    expect(mine.map((m) => m.steps)).toEqual([1]);
    expect(g.sleep!.frightened).toHaveLength(1);
  });

  it('Paura: finisce quando la testa si allinea', () => {
    let g = ordine([1, 3, 5, 2]);
    g = applySleepMove(g, { pos: 1, steps: -2 }); // 3 → 4, a uno scatto dalla testa sopra (5)
    g = applySleepMove(g, { pos: 3, steps: 1 });
    g = applySleepMove(g, { pos: 1, steps: 1 }); // si allinea con la testa 2: la paura finisce
    expect(g.o[1]).toBe(g.o[2]);
    expect(g.sleep!.frightened).toEqual([]);
    expect(g.log[g.log.length - 1].fearEnd).toEqual([1]);
    // da ora è una testa normale: gira insieme al suo gruppo
    expect(sleepMoves(g).some((m) => m.steps > 0 && m.pos === 1)).toBe(true);
  });

  it("Paura: finisce anche se è l'avversario a creare l'allineamento", () => {
    let g = ordine([1, 3, 2, 5]);
    g = applySleepMove(g, { pos: 1, steps: -2 }); // 3 → 4
    expect(g.o).toEqual([1, 4, 2, 5]);
    g = applySleepMove(g, { pos: 2, steps: 2 }); // l'avversario porta la testa 2 da 2 a 4: si allinea con la testa impaurita
    expect(g.o[1]).toBe(g.o[2]);
    expect(g.sleep!.frightened).toEqual([]);
    expect(g.log[g.log.length - 1].fearEnd).toEqual([1]);
  });

  it("Paura: l'avversario può toglierla con la propria, oppure farne una sua", () => {
    let g = ordine([1, 3, 5, 2]);
    g = applySleepMove(g, { pos: 1, steps: -2 });
    expect(canCancelFear(g)).toBe(true);
    const moves = sleepMoves(g);
    expect(moves.some((m) => m.steps === -3 && m.pos === 1)).toBe(true); // togliere
    expect(moves.some((m) => m.steps === -2 && m.pos !== 1)).toBe(true); // oppure spaventarne un'altra
    const cancelled = applySleepMove(g, { pos: 1, steps: -3 });
    expect(cancelled.sleep!.frightened).toEqual([]);
    expect(cancelled.sleep!.fearUsed).toEqual([true, true]);
    expect(cancelled.o).toEqual(g.o); // la testa resta dov'è
    // con una Paura propria: due teste impaurite, ognuna di chi l'ha spaventata
    const both = applySleepMove(g, { pos: 3, steps: -2 });
    expect(both.sleep!.frightened).toHaveLength(2);
    expect(both.sleep!.frightened!.map((f) => f.owner).sort()).toEqual([0, 1]);
  });

  it('Paura: non si può usare se ruotando di uno scatto la testa si allineerebbe', () => {
    const g = ordine([1, 3, 4, 2]); // la testa 1 (3) +1 = 4 = come la testa 2
    expect(sleepMoves(g).some((m) => m.steps === -2 && m.pos === 1)).toBe(false);
    expect(sleepMoves(g).some((m) => m.steps === -2 && m.pos === 3)).toBe(true);
  });

  it('Paura in Caos: lo scatto conta nel giro della testa e non si oltrepassa il Fuoco', () => {
    let g = createTournamentGame(4, 0, true);
    g = applySleepMove(g, { pos: 1, steps: 3 }); // [0,3,0,0]
    g = applySleepMove(g, { pos: 2, steps: -2 }); // il giocatore 1 spaventa la testa 2: 0 → 1
    expect(g.o).toEqual([0, 3, 1, 0]);
    expect(openTurns(g, 2)).toBe(1);
    expect(g.sleep!.frightened).toEqual([{ pos: 2, owner: 1 }]);
    expect(sleepMoves(g).some((m) => m.steps > 0 && m.pos === 2)).toBe(false); // il giocatore 0 non può muoverla
  });
});

describe('versione torneo 2: il solutore compatto coincide con le regole', () => {
  it('stesse mosse e stessi stati su partite casuali dopo il Caos', () => {
    let checked = 0;
    for (const n of [4, 5, 6]) {
      const sv = makeV2Solver(n);
      for (let seed = 0; seed < 40; seed++) {
        const rng = createRng(seed * 17 + n);
        let g = toOrdine(n, seed + 100);
        let plies = 0;
        while (!g.over && plies < 80) {
          const legal = sleepMoves(g).map(mv).sort();
          const S = v2StateOf(g);
          const mine = sv.expand(S);
          expect(mine.map((m) => mv(m.mv)).sort()).toEqual(legal);
          // ogni mossa: stesso esito (vincitore, giocatore di turno, orientamenti)
          for (const m of mine) {
            const real = applySleepMove(g, m.mv);
            const r = m.winner !== undefined ? ({ over: true, winner: m.winner } as const) : sv.settle(m.ns!, S.cur);
            if (r.over) {
              expect(real.over).toBe(true);
              expect(real.winner).toBe(r.winner);
            } else {
              expect(real.over).toBe(false);
              expect(real.current).toBe(r.st.cur);
              expect(real.o).toEqual(r.st.o);
              expect(v2StateOf(real)).toEqual(r.st);
            }
            checked++;
          }
          const m = legalPick(g, rng);
          g = applySleepMove(g, m);
          plies++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 120000);

  it('i bot giocano partite intere (Caos, Ordine, effetti) senza errori', () => {
    for (const [n, level, games] of [[4, 0, 30], [5, 1, 12], [6, 2, 4], [4, 3, 3]] as const) {
      for (let s = 0; s < games; s++) {
        const rng = createRng(s + 11);
        let g = createTournamentGame(n, (s % 2) as 0 | 1, true);
        let plies = 0;
        while (!g.over && plies < 300) {
          const m = botAnyMove(g, level, () => rng.next());
          expect(sleepMoves(g).some((x) => x.pos === m.pos && x.steps === m.steps)).toBe(true);
          g = applySleepMove(g, m);
          plies++;
        }
        expect(g.over).toBe(true);
      }
    }
  }, 240000);
});

function legalPick(g: IState, rng: { next: () => number }): IMove {
  const all = sleepMoves(g);
  return all[Math.floor(rng.next() * all.length)];
}
