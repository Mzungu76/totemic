import { describe, expect, it } from 'vitest';
import { createTournamentGame } from '../interlock/opening';
import { botAnyMove } from '../interlock/opening';
import { applySleepMove, canRageAnimal, canSleep, fearMoves, frightenedAt, inOpening, ragePartners, sleepMoves } from '../interlock/sleep';
import { createRng } from '../model/rng';
import type { IState } from '../interlock/model';

/** Porta una partita da torneo 2 oltre il Caos con mosse casuali (nessun effetto). */
function toOrder(n: number, seed: number): IState {
  const rng = createRng(seed);
  let g = createTournamentGame(n, 0, true);
  while (inOpening(g)) {
    const mv = sleepMoves(g).filter((m) => m.steps > 0);
    g = applySleepMove(g, mv[Math.floor(rng.next() * mv.length)]);
  }
  return g;
}

describe('versione torneo 2', () => {
  it('niente effetti in contemporanea: con un sonno in corso non si può fare altro', () => {
    let g = toOrder(4, 1);
    expect(canSleep(g)).toBe(true);
    const z = sleepMoves(g).find((m) => m.steps === 0)!;
    g = applySleepMove(g, z);
    expect(g.sleep!.sleeper).toBeGreaterThanOrEqual(0);
    expect(sleepMoves(g).filter((m) => m.steps <= 0)).toHaveLength(0);
  });

  it('Rabbia: colpisce la testa e un vicino a scelta', () => {
    const g = toOrder(5, 2);
    const head = [0, 1, 2, 3, 4].find((p) => canRageAnimal(g, p) && ragePartners(g, p).length === 2)!;
    expect(head).toBeDefined();
    const rageMoves = sleepMoves(g).filter((m) => m.steps === -1 && m.pos === head);
    expect(rageMoves.map((m) => m.to).sort()).toEqual([head - 1, head + 1].sort());
    const after = applySleepMove(g, rageMoves[0]);
    expect(after.sleep!.angryAll).toEqual([head, rageMoves[0].to]);
    // un solo effetto per animale: i due non possono più riceverne altri
    expect(after.sleep!.slept).toEqual(expect.arrayContaining([head, rageMoves[0].to!]));
  });

  it('Paura: la testa si sposta e resta bloccata per tutta la mossa dell\'avversario', () => {
    const g = toOrder(5, 3);
    const f = fearMoves(g)[0];
    expect(f).toBeDefined();
    const after = applySleepMove(g, f);
    expect(frightenedAt(after, f.to!)).toMatchObject({ owner: g.current });
    // nessuna rotazione muove la testa bloccata
    for (const m of sleepMoves(after).filter((x) => x.steps > 0)) {
      const next = applySleepMove(after, m);
      expect(next.o[f.to!]).toBe(after.o[f.to!]);
    }
    // dopo la mossa dell'avversario si sblocca
    const rot = sleepMoves(after).find((m) => m.steps > 0)!;
    expect(applySleepMove(after, rot).sleep!.frightened).toBeUndefined();
  });

  it('i bot giocano sempre mosse legali, a tutti i livelli, fino alla fine', () => {
    for (const [n, level, seed] of [[4, 0, 5], [4, 1, 6], [4, 2, 7], [5, 3, 8]] as const) {
      const rng = createRng(seed);
      let g = createTournamentGame(n, 0, true);
      let plies = 0;
      while (!g.over && plies < 400) {
        const m = botAnyMove(g, level, () => rng.next());
        expect(sleepMoves(g).some((x) => x.pos === m.pos && x.steps === m.steps && x.to === m.to)).toBe(true);
        g = applySleepMove(g, m);
        plies++;
      }
      expect(g.over).toBe(true);
    }
  }, 120_000);
});
