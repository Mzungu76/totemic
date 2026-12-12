import { describe, expect, it } from 'vitest';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, inOpening, sleepMoves, withRounds } from '../interlock/sleep';
import { fireClosingWins, fireMoves, fireOpeningMove, fireOpeningMoveFor, fireOpeningWins } from '../interlock/fireOpening';
import { voloBotMove } from '../interlock/voloBot';
import { legalOr } from '../../services/sleepBotClient';
import { createRng } from '../model/rng';

/** Partita senza Magie come in app: Volo e Balzo, apertura «dal Fuoco». */
const noMagic = (n: number, starter: 0 | 1 = 0, target = 2): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), target, 0, true, true, true);
const key = (m: IMove) => `${m.pos},${m.steps},${m.to ?? ''}`;

describe('Bot nell’apertura «dal Fuoco» (12/12/2026)', () => {
  it('tabelle di chiusura: stesse quote del calcolo esatto (chi muove dopo la chiusura vince 548/625 a 4 teste, 2781/3125 a 5)', () => {
    for (const [n, wins] of [[4, 548], [5, 2781]] as const) {
      let w = 0;
      for (let c = 0; c < 5 ** n; c++) {
        const o = Array.from({ length: n }, (_, i) => 1 + (Math.floor(c / 5 ** i) % 5));
        if (fireClosingWins(o)) w++;
      }
      expect(w).toBe(wins);
    }
  });

  it('le mosse del calcolo sono quelle dell’app, e chi inizia a 5 teste perde con gioco perfetto (come nella valutazione)', () => {
    const rng = createRng(3);
    for (const n of [4, 5]) {
      let s = noMagic(n);
      while (inOpening(s)) {
        const app = sleepMoves(s).map(key).sort();
        expect(fireMoves(s.o).map(key).sort()).toEqual(app);
        const all = sleepMoves(s);
        s = applySleepMove(s, all[Math.floor(rng.next() * all.length)]);
      }
    }
    expect(fireOpeningWins([0, 0, 0, 0])).toBe(true);
    expect(fireOpeningWins([0, 0, 0, 0, 0])).toBe(false);
  });

  it('il bot gioca sempre una mossa legale e, se vince, tiene la vittoria', () => {
    const rng = createRng(9);
    const rand = () => rng.next();
    for (const n of [4, 5]) {
      for (let gi = 0; gi < 6; gi++) {
        let s = noMagic(n, (gi % 2) as 0 | 1);
        while (inOpening(s)) {
          const legal = sleepMoves(s).map(key);
          for (let level = 0; level <= 3; level++) expect(legal).toContain(key(voloBotMove(s, level, rand)));
          const m = fireOpeningMoveFor(s, rand)!;
          expect(legal).toContain(key(m));
          if (fireOpeningWins(s.o)) {
            const o2 = s.o.map((v, i) => (i === m.pos ? m.steps : v));
            expect(o2.every((v) => v > 0) ? !fireClosingWins(o2) : !fireOpeningWins(o2)).toBe(true);
          }
          s = applySleepMove(s, legal.length ? sleepMoves(s)[Math.floor(rand() * legal.length)] : m);
        }
      }
    }
  });

  it('non si applica con le Magie o senza Volo (tabelle diverse)', () => {
    const rand = () => 0.5;
    expect(fireOpeningMoveFor(withRounds(createGameFrom([1, 1, 1, 1, 1], 0), 2), rand)).toBeNull();
    expect(fireOpeningMoveFor(withRounds(createGameFrom([1, 1, 1, 1, 1], 0), 2, 0, false, false, true), rand)).toBeNull();
    expect(fireOpeningMove([1, 2, 3, 4, 5], rand)).toBeNull();
  });

  it('rete di sicurezza: una mossa non legale del bot si sostituisce con una legale', () => {
    const s = applySleepMove(noMagic(6), { pos: 0, steps: 5 });
    const bad = { pos: 0, steps: 5 };
    const m = legalOr(s, bad, 7);
    expect(sleepMoves(s).map(key)).toContain(key(m));
    const good = sleepMoves(s)[3];
    expect(legalOr(s, good, 7)).toBe(good);
  });
});
