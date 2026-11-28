import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { applySleepMove, botSleepMove, canChase, chaseMoves, chaseResult, effectOfAnimal, sleepMoves, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current), false, false, true), turn });
const FIX = [3, 1, 4, 4, 2, 5];

describe('Inseguimento (variante di prova)', () => {
  it('non alla prima mossa; compare solo con la variante; la variante include la Rabbia', () => {
    expect(canChase(game(FIX, 0, 0))).toBe(false);
    expect(sleepMoves(game(FIX, 0, 0)).every((m) => m.chaser === undefined)).toBe(true);
    expect(canChase(game(FIX))).toBe(true);
    expect(sleepMoves(game(FIX)).some((m) => m.steps === -1)).toBe(true);
    const plain: IState = { ...withSleep(createGameFrom(FIX, 0), false, true), turn: 1 };
    expect(chaseMoves(plain)).toHaveLength(0);
    expect(() => applySleepMove(plain, { pos: 0, steps: 1, chaser: 2 })).toThrow();
  });

  it('il primo gira con le regole normali, poi l’inseguitore gira fino alla stessa direzione saltando gli allineamenti', () => {
    const g = game(FIX);
    // il Bisonte (pos 1, orientamento 1) gira di 2 → 3, si allinea con la base (3); l'inseguitore è il gruppo [4,4]? no: deve avere direzione diversa
    const m = chaseMoves(g, 1, 2).find((x) => x.chaser === 4)!;
    expect(m).toBeTruthy();
    const o2 = chaseResult(FIX, m);
    expect(o2).toEqual([3, 3, 4, 4, 3, 5].map((v, i) => (i === 4 ? 3 : v)));
    const n = applySleepMove(g, m);
    expect(n.o).toEqual(o2);
    expect(effectOfAnimal(n, 1)).toBe('chase');
    expect(n.sleep!.chaseUsed).toEqual([true, false]);
    expect(n.current).toBe(1);
    expect(canChase(n)).toBe(true); // tocca all'altro
  });

  it('monouso per giocatore; un solo effetto per animale; il gruppo fermo al Fuoco non insegue; chi ha già lo stesso orientamento non insegue', () => {
    let g = game(FIX);
    const m = chaseMoves(g)[0];
    g = applySleepMove(g, m);
    g = applySleepMove(g, sleepMoves(g).find((x) => x.steps > 0 && x.chaser === undefined)!);
    expect(g.current).toBe(0);
    expect(canChase(g)).toBe(false);
    for (const x of chaseMoves(game([0, 0, 2, 3, 3, 5]))) expect(x.chaser).not.toBeLessThan(2);
    for (const x of chaseMoves(g)) expect(g.sleep!.slept).not.toContain(x.pos);
  });

  it('l’inseguimento non può chiudere il totem', () => {
    // [3,3,5,5]: il gruppo 3 gira di 2 e si allinea... qualunque inseguimento che porterebbe tutto a 0 è escluso
    const g = game([1, 4, 4, 1]);
    for (const m of chaseMoves(g)) expect(chaseResult(g.o, m).every((v) => v === 0)).toBe(false);
    for (const o of [[0, 2, 2, 4], [0, 0, 3, 5], [1, 3, 5, 5]]) for (const m of chaseMoves(game(o))) expect(chaseResult(o, m).every((v) => v === 0)).toBe(false);
  });

  it('i bot giocano sempre mosse legali con l’Inseguimento, entro il tempo', () => {
    for (let level = 0; level <= 3; level++) {
      const rng = createRng(5 + level);
      let g = game(FIX);
      let worst = 0;
      for (let i = 0; i < (level === 3 ? 12 : 40) && !g.over; i++) {
        const t0 = Date.now();
        const m = botSleepMove(g, level, () => rng.next());
        worst = Math.max(worst, Date.now() - t0);
        expect(sleepMoves(g)).toContainEqual(m);
        g = applySleepMove(g, m);
      }
      expect(worst).toBeLessThan(4000);
    }
  });
});
