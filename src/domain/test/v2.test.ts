import { describe, expect, it } from 'vitest';
import { createRng } from '../model/rng';
import { angrySet, applySleepMove, canCancelFear, inOpening, openTurns, sleepMoves } from '../interlock/sleep';
import { botAnyMove, createTournamentGame } from '../interlock/opening';
import { makeV2Solver, v2StateOf } from '../interlock/v2';
import type { IMove, IState } from '../interlock/model';

const mv = (m: IMove) => `${m.pos}:${m.steps}`;
/** `fo` (chi ha impaurito) conta solo se c'è una Paura in sospeso. */
const norm = <T extends { fp: number; fo: number }>(s: T): T => ({ ...s, fo: s.fp < 0 ? 0 : s.fo });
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

  it('Paura: all\'inizio del turno di chi l\'ha giocata le teste vicine si allineano alla testa impaurita', () => {
    let done = false;
    for (let seed = 0; seed < 80 && !done; seed++) {
      let g = toOrdine(5, seed);
      const fa = sleepMoves(g).find((m) => m.steps === -2 && g.o.slice(1).every((v, k) => v !== g.o[k]));
      if (!fa) continue;
      const me = g.current;
      const X = fa.pos;
      g = applySleepMove(g, fa);
      expect(g.sleep!.fearPending).toEqual({ pos: X, owner: me });
      // l'avversario muove (una rotazione qualsiasi che non tocchi X né i vicini, se c'è)
      const rot = sleepMoves(g).find((m) => m.steps > 0);
      const o0 = g.o[X];
      g = applySleepMove(g, rot!);
      if (g.over) continue;
      expect(g.sleep!.fearPending).toBeUndefined(); // scattata
      expect(g.current).toBe(me);
      const ev = g.log[g.log.length - 1].fearTrigger!;
      expect(ev.pos).toBe(X);
      for (const j of ev.changed) expect(g.o[j]).toBe(g.o[X]);
      void o0;
      done = true;
    }
    expect(done).toBe(true);
  });

  it('Paura: l\'avversario può toglierla con la propria, e la Paura non scatta', () => {
    for (let seed = 0; seed < 80; seed++) {
      let g = toOrdine(5, seed);
      const fa = sleepMoves(g).find((m) => m.steps === -2);
      if (!fa) continue;
      const before = [...g.o];
      g = applySleepMove(g, fa);
      expect(canCancelFear(g)).toBe(true);
      const cancel = sleepMoves(g).find((m) => m.steps === -3)!;
      g = applySleepMove(g, cancel);
      expect(g.sleep!.fearPending).toBeUndefined();
      expect(g.sleep!.fearUsed).toEqual([true, true]);
      expect(g.o).toEqual(before); // nessun allineamento
      return;
    }
    throw new Error('nessuna Paura possibile');
  });

  it('Paura in Caos: la testa ruota in avanti fino a lei senza oltrepassare il Fuoco', () => {
    let g = createTournamentGame(4, 0, true);
    g = applySleepMove(g, { pos: 1, steps: 3 }); // [0,3,0,0]
    const fa = sleepMoves(g).find((m) => m.steps === -2 && m.pos === 1)!; // il giocatore 1 spaventa la testa 1
    g = applySleepMove(g, fa);
    g = applySleepMove(g, { pos: 3, steps: 1 }); // il giocatore 0 muove: poi scatta la Paura per il giocatore 1
    // le vicine di 1 (posizioni 0 e 2) si allineano a lei (orientamento 3) ruotando in avanti: 0→3 e 0→3
    expect(g.o[0]).toBe(3);
    expect(g.o[2]).toBe(3);
    expect(openTurns(g, 0)).toBe(3);
    expect(openTurns(g, 2)).toBe(3);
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
              expect(norm(v2StateOf(real))).toEqual(norm(r.st));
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
