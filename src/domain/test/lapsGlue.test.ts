import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, groupAt, sleepMoves, stateLocks, withLaps, withMix } from '../interlock/sleep';
import { splitProgress } from '../interlock/laps';
import { createRng } from '../model/rng';

/** Partita Due giri o Mix con un avanzamento dato (0..12 per testa). */
const at = (mk: (s: IState) => IState, c: number[]): IState => {
  const g = mk(createGameFrom(c.map(() => 1), 0));
  const { o, laps } = splitProgress(c);
  return { ...g, o, turn: 5, sleep: { ...g.sleep!, laps } };
};

describe('Due giri e Mix: effetti degli allineamenti (onda di luce sul giunto, Fuoco)', () => {
  for (const [name, mk] of [['Due giri', withLaps], ['Mix', withMix]] as const) {
    it(`${name}: l'effetto parte esattamente quando la mossa crea un collegamento ai bordi del gruppo`, () => {
      const rng = createRng(3);
      for (let k = 0; k < 150; k++) {
        let s = mk(createGameFrom([0, 0, 0, 0, 0], (k % 2) as 0 | 1));
        while (!s.over) {
          const ms = sleepMoves(s).filter((m) => m.steps > 0);
          if (!ms.length) {
            s = applySleepMove(s, sleepMoves(s)[0]);
            continue;
          }
          const m = ms[Math.floor(rng.next() * ms.length)];
          const g = groupAt(s, m.pos)!;
          const before = stateLocks(s);
          const n = applySleepMove(s, m);
          const after = stateLocks(n);
          const ev = n.log.at(-1)!;
          const fireStop = name === 'Due giri' && g.lo === 0 && n.o[0] === 0 && n.sleep!.laps![0] === 1; // sosta della base al Fuoco
          expect(ev.gluedBelow).toBe((after[g.lo] && !before[g.lo]) || fireStop);
          expect(ev.gluedAbove).toBe(g.hi + 1 < after.length && after[g.hi + 1] && !before[g.hi + 1]);
          s = n;
        }
      }
    });

    it(`${name}: anche la mossa che chiude l'apertura fa partire l'effetto se allinea due teste`, () => {
      const n = applySleepMove(at(mk, [2, 0, 3, 5, 5]), { pos: 1, steps: 2 }); // l'ultima testa lascia il Fuoco e si allinea alla base
      expect(n.log.at(-1)!.gluedBelow).toBe(true);
      expect(stateLocks(n)[1]).toBe(true);
    });
  }

  it('Mix: la base sul Fuoco a fine primo giro non si ferma e non si lega (niente effetto del Fuoco)', () => {
    const n = applySleepMove(at(withMix, [5, 2, 3, 11, 11]), { pos: 0, steps: 1 });
    expect(n.log.at(-1)!.gluedBelow).toBe(false);
    expect(stateLocks(n)[0]).toBe(false);
  });
});
