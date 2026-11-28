import { describe, expect, it } from 'vitest';
import { createGameFrom, type IState } from '../interlock/model';
import { animalAt, applySleepMove, botSleepMove, canFear, effectOfAnimal, fearMoves, sleepMoves, withSleep } from '../interlock/sleep';
import { createRng } from '../model/rng';

const game = (o: number[], current: 0 | 1 = 0, turn = 1): IState => ({ ...withSleep(createGameFrom(o, current), false, false, true), turn });
const dests = (g: IState, pos: number) => fearMoves(g, pos).map((m) => m.to);

describe('Paura (variante di prova, «rompe e crea»)', () => {
  it('non alla prima mossa e solo con la variante; include Sonno e Rabbia', () => {
    expect(canFear(game([1, 2, 3, 4], 0, 0))).toBe(false);
    expect(sleepMoves(game([1, 2, 3, 4], 0, 0)).every((m) => m.steps > 0)).toBe(true);
    expect(canFear(game([1, 2, 3, 4]))).toBe(true);
    const g = game([1, 2, 3, 4]);
    expect(sleepMoves(g).some((m) => m.steps === 0)).toBe(true);
    expect(sleepMoves(g).some((m) => m.steps === -1)).toBe(true);
    const plain: IState = { ...withSleep(createGameFrom([1, 2, 3, 4], 0), false, true), turn: 1 };
    expect(fearMoves(plain)).toHaveLength(0);
    expect(() => applySleepMove(plain, { pos: 0, steps: -2, to: 3 })).toThrow();
  });

  it('la testa si sposta e mantiene l’orientamento; le altre scivolano; riceve l’effetto e l’effetto finisce subito', () => {
    const g = game([1, 2, 3, 4]);
    const n = applySleepMove(g, { pos: 0, steps: -2, to: 3 });
    expect(n.o).toEqual([2, 3, 4, 1]); // la testa con 1 sale in cima, le altre cadono di un posto
    expect(n.sleep!.perm).toEqual([1, 2, 3, 0]);
    expect(animalAt(n, 3)).toBe(0);
    expect(effectOfAnimal(n, 3)).toBe('fear');
    expect(n.sleep!.fearUsed).toEqual([true, false]);
    expect(n.sleep!.sleeper).toBe(-1);
    expect(n.sleep!.angry ?? -1).toBe(-1);
    expect(n.current).toBe(1);
    // verso il basso le altre si alzano
    const m = applySleepMove(game([1, 2, 3, 4]), { pos: 3, steps: -2, to: 0 });
    expect(m.o).toEqual([4, 1, 2, 3]);
  });

  it('può rompere e creare allineamenti; niente mosse a vuoto', () => {
    const broke = game([2, 2, 4, 5]);
    expect(dests(broke, 0)).toContain(3); // [2,4,5,2]: rompe 2-2
    expect(dests(broke, 0)).not.toContain(1); // stesso totem: mossa a vuoto
    // la testa 3 in cima si sposta accanto all'altra 3: si crea un allineamento nuovo
    const creates = game([1, 3, 5, 3]);
    expect(dests(creates, 3)).toContain(1); // [1,3,3,5]
    expect(applySleepMove(creates, { pos: 3, steps: -2, to: 1 }).o).toEqual([1, 3, 3, 5]);
    // e una testa a 0 portata alla base si allinea al Fuoco
    const fire = game([2, 3, 0, 5]);
    expect(applySleepMove(fire, { pos: 2, steps: -2, to: 0 }).o).toEqual([0, 2, 3, 5]);
  });

  it('il segno di effetto segue la testa quando le altre scivolano', () => {
    const base = game([1, 2, 3, 4]);
    const g: IState = { ...base, sleep: { ...base.sleep!, slept: [2], fx: ['r'] } }; // la testa in posizione 2 ha già ricevuto la Rabbia
    const n = applySleepMove(g, { pos: 0, steps: -2, to: 3 });
    expect(n.sleep!.slept).toEqual([1, 3]); // la testa con la Rabbia è scivolata in posizione 1; quella spostata è in 3
    expect(n.sleep!.fx).toEqual(['r', 'f']);
    expect(effectOfAnimal(n, 1)).toBe('rage');
    expect(effectOfAnimal(n, 3)).toBe('fear');
    // una testa che ha già un effetto non si sposta
    expect(dests(g, 2)).toEqual([]);
  });

  it('una volta per giocatore; non mentre c’è un altro effetto', () => {
    let g = game([1, 2, 3, 4]);
    g = applySleepMove(g, fearMoves(g)[0]);
    expect(canFear(g)).toBe(true); // tocca all'altro
    g = applySleepMove(g, sleepMoves(g).find((m) => m.steps > 0)!);
    expect(g.current).toBe(0);
    expect(canFear(g)).toBe(false); // chi l'ha già usata
    const slept = applySleepMove(game([1, 2, 3, 4]), { pos: 1, steps: 0 });
    expect(canFear(slept)).toBe(false); // sonno in corso
    expect(canFear(applySleepMove(game([1, 2, 3, 4]), { pos: 3, steps: -1 }))).toBe(false); // rabbia in corso
  });

  it('in 3000 partite casuali: orientamenti conservati, permutazione valida', () => {
    const rng = createRng(123);
    let fears = 0;
    for (let i = 0; i < 3000; i++) {
      const n = 4 + (i % 3);
      const o = Array.from({ length: n }, () => Math.floor(rng.next() * 6));
      if (o.every((v) => v === 0)) continue;
      let g = game(o, (i % 2) as 0 | 1, 0);
      for (let k = 0; k < 80 && !g.over; k++) {
        const ms = sleepMoves(g);
        expect(ms.length).toBeGreaterThan(0);
        const m = ms[Math.floor(rng.next() * ms.length)];
        const next = applySleepMove(g, m);
        if (m.steps === -2) {
          fears++;
          expect([...next.o].sort()).toEqual([...g.o].sort());
          const perm = next.sleep!.perm!;
          expect([...perm].sort()).toEqual(g.o.map((_, x) => x));
          for (let p = 0; p < n; p++) expect(next.o[p]).toBe(g.o[g.sleep!.perm!.indexOf(perm[p])]); // ogni testa ha conservato il suo orientamento
          expect(new Set(next.sleep!.slept).size).toBe(next.sleep!.slept.length);
        }
        g = next;
      }
    }
    expect(fears).toBeGreaterThan(0);
  });

  it('i bot giocano sempre mosse legali con la Paura, entro il tempo', () => {
    for (let level = 0; level <= 3; level++) {
      const rng = createRng(9 + level);
      let g = game([3, 1, 4, 4, 2, 5], 0, 0);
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
  }, 120_000);
});
