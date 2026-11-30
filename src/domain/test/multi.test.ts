import { describe, expect, it } from 'vitest';
import { createGameFrom } from '../interlock/model';
import { applySleepMove, canRage, canSleep, canSleepAnimal, sleepMoves, sleepSolve, withSleep } from '../interlock/sleep';

const game = (o: number[], multi: boolean) => ({ ...withSleep(createGameFrom(o, 0), false, true, false, false, false, multi), turn: 3 });

describe('Sonno e Rabbia ripetibili', () => {
  it('chi ha già usato il sonno può riusarlo (e la rabbia), ma ogni animale riceve un solo effetto', () => {
    for (const multi of [false, true]) {
      let g = game([1, 2, 4, 5], multi);
      g = applySleepMove(g, { pos: 1, steps: 0 }); // il giocatore 0 addormenta l'animale 1
      expect(g.sleep!.sleeper).toBe(1);
      // l'avversario gira una testa libera e il sonno finisce all'inizio del turno del giocatore 0
      const rot = sleepMoves(g).find((m) => m.steps > 0)!;
      g = applySleepMove(g, rot);
      expect(g.current).toBe(0);
      expect(canSleep(g)).toBe(multi); // senza `multi` il suo sonno è già stato usato
      if (multi) {
        expect(canSleepAnimal(g, 1)).toBe(false); // l'animale 1 ha già ricevuto un effetto
        expect(canRage(g)).toBe(true);
        const again = sleepMoves(g).filter((m) => m.steps === 0);
        expect(again.length).toBeGreaterThan(0);
        expect(again.every((m) => m.pos !== 1)).toBe(true);
        const g2 = applySleepMove(g, again[0]);
        expect(g2.sleep!.slept).toHaveLength(2);
        expect(g2.sleep!.used).toEqual([false, false]);
      }
    }
  });
  it('il solutore compatto coincide con il motore (3 teste, con e senza ripetizione)', () => {
    const memo = new Map<string, boolean>();
    const key = (g: ReturnType<typeof game>) => JSON.stringify([g.o, g.current, g.sleep!.sleeper, g.sleep!.slept, g.sleep!.angry, g.sleep!.used, g.sleep!.rageUsed, g.sleep!.multi ?? false]);
    const win = (g: ReturnType<typeof game>): boolean => {
      const k = key(g);
      const hit = memo.get(k);
      if (hit !== undefined) return hit;
      memo.set(k, false);
      let res = false;
      for (const m of sleepMoves(g)) {
        const n = applySleepMove(g, m);
        if (n.over ? n.winner === g.current : n.current === g.current ? win(n as typeof g) : !win(n as typeof g)) {
          res = true;
          break;
        }
      }
      memo.set(k, res);
      return res;
    };
    let tested = 0;
    for (const o of [[1, 2, 4], [2, 3, 5], [4, 4, 1], [5, 1, 3], [3, 5, 2], [1, 3, 3]]) {
      for (const multi of [false, true]) {
        const g = game(o, multi);
        expect(win(g), `${o} multi=${multi}`).toBe(sleepSolve(g).win);
        tested++;
      }
    }
    expect(tested).toBe(12);
  });
});
