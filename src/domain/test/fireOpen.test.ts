import { describe, expect, it } from 'vitest';
import { createGameFrom, type IMove, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, fireOpenLinks, inOpening, openingSteps, sleepMoves, whyCannotRotate, withRounds } from '../interlock/sleep';
import { spezzaCompactMoves } from '../interlock/spezzaBot';
import { startState } from '../../online/match';
import { createRng } from '../model/rng';

/** Partita senza Magie come in app: Volo e Balzo, apertura «dal Fuoco». */
const noMagic = (n: number, starter: 0 | 1 = 0, target = 1): IState => withRounds(createGameFrom(Array.from({ length: n }, () => 1), starter), target, 0, true, true, true);
const key = (m: IMove) => `${m.pos},${m.steps},${m.to ?? ''}`;
const play = (s: IState, ms: IMove[]) => ms.reduce((x, m) => applySleepMove(x, m), s);

describe('Apertura «dal Fuoco» (partite senza Magie, dal 12/12/2026)', () => {
  it('vale solo dove la si chiede: senza Magie in app e online, non con le Magie', () => {
    expect(noMagic(5).sleep!.fireOpen).toBe(true);
    expect(withRounds(createGameFrom([1, 1, 1, 1, 1], 0), 1, 0).sleep!.fireOpen).toBeUndefined();
    expect(withRounds(createGameFrom([1, 1, 1, 1, 1], 0), 1).sleep!.fireOpen).toBeUndefined();
    expect(startState({ starter: 0, blocks: 5, target: 2, magie: 0 }).sleep!.fireOpen).toBe(true);
    expect(startState({ starter: 0, blocks: 5, target: 2 }).sleep!.fireOpen).toBeUndefined();
  });

  it('una testa già girata non si rigira: l’apertura dura esattamente una mossa per testa', () => {
    for (const n of [4, 5, 6]) {
      let s = noMagic(n);
      s = applySleepMove(s, { pos: 0, steps: 5 });
      expect(sleepMoves(s).some((m) => m.pos === 0)).toBe(false);
      expect(whyCannotRotate(s, 0).kind).toBe('openingTurned');
      for (let p = 1; p < n; p++) {
        expect(inOpening(s)).toBe(true);
        s = applySleepMove(s, { pos: p, steps: ((p * 2) % 5) + 1 });
      }
      expect(inOpening(s)).toBe(false);
    }
  });

  it('al più un collegamento fra teste girate (due a 6 teste)', () => {
    expect([4, 5, 6].map(fireOpenLinks)).toEqual([1, 1, 2]);
    // 5 teste: 3-3 crea il collegamento permesso; poi nessun altro
    let s = play(noMagic(5), [{ pos: 0, steps: 3 }, { pos: 1, steps: 3 }]);
    expect(openingSteps(s, 2)).toEqual([1, 2, 4, 5]);
    s = play(s, [{ pos: 3, steps: 2 }]);
    expect(openingSteps(s, 2)).toEqual([1, 4, 5]);
    expect(openingSteps(s, 4)).toEqual([1, 3, 4, 5]);
    expect(() => applySleepMove(s, { pos: 2, steps: 3 })).toThrow();
    // 6 teste: due collegamenti sì, il terzo no (5-5-5-5… non si può fare)
    let t = play(noMagic(6), [{ pos: 0, steps: 5 }, { pos: 1, steps: 5 }, { pos: 2, steps: 5 }]);
    expect(openingSteps(t, 3)).toEqual([1, 2, 3, 4]);
    t = play(t, [{ pos: 4, steps: 2 }]);
    expect(openingSteps(t, 5)).toEqual([1, 3, 4, 5]);
  });

  it('il bot gioca solo mosse legali e il suo modello compatto conosce la regola', () => {
    const rng = createRng(31);
    for (let k = 0; k < 6; k++) {
      let s = noMagic(4 + (k % 3), (k % 2) as 0 | 1);
      let guard = 0;
      while (inOpening(s) && guard++ < 20) {
        expect(spezzaCompactMoves(s).map(key).sort()).toEqual(sleepMoves(s).map(key).sort());
        const m = botSleepMove(s, k % 4, () => rng.next());
        expect(sleepMoves(s).some((x) => key(x) === key(m))).toBe(true);
        s = applySleepMove(s, m);
      }
      expect(inOpening(s)).toBe(false);
      expect(guard).toBe(s.o.length);
    }
  }, 60_000);
});
