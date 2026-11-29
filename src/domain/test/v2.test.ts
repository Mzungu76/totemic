import { describe, expect, it } from 'vitest';
import { createTournamentGame } from '../interlock/opening';
import { botAnyMove } from '../interlock/opening';
import { applySleepMove, canRageAnimal, canSleep, fearMoves, frightenedAt, inOpening, ragePartners, sleepMoves, sleepMustWin } from '../interlock/sleep';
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

  it('Rabbia: colpisce la testa e un vicino a scelta, e le due ruotano di uno scatto', () => {
    const g = toOrder(5, 2);
    const head = [0, 1, 2, 3, 4].find((p) => canRageAnimal(g, p) && ragePartners(g, p).length === 2);
    expect(head).toBeDefined();
    const rageMoves = sleepMoves(g).filter((m) => m.steps === -1 && m.pos === head);
    expect(rageMoves.map((m) => m.to).sort()).toEqual([head! - 1, head! + 1].sort());
    const m = rageMoves[0];
    const after = applySleepMove(g, m);
    expect(after.sleep!.angryAll).toEqual([head, m.to]);
    // le due teste ruotano di uno scatto, le altre restano ferme
    after.o.forEach((v, i) => expect(v).toBe(i === head || i === m.to ? (g.o[i] + 1) % 6 : g.o[i]));
    // un solo effetto per animale: i due non possono più riceverne altri
    expect(after.sleep!.slept).toEqual(expect.arrayContaining([head!, m.to!]));
    // nella mossa dell'avversario nessun collegamento delle due teste si chiude
    for (const r of sleepMoves(after).filter((x) => x.steps > 0)) {
      const n = applySleepMove(after, r);
      for (const q of [head!, m.to!]) {
        for (const l of [q, q + 1]) {
          if (l >= g.o.length) continue;
          const closed = (o: number[]) => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
          if (!closed(after.o)) expect(closed(n.o)).toBe(false);
        }
      }
    }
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

  it('il solutore compatto concorda con il motore (Rabbia di coppia e Paura con blocco, anche con la testa bloccata)', () => {
    let checked = 0;
    let withFreeze = 0;
    let withRage = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const rng = createRng(seed * 7);
      let g = toOrder(4, seed);
      for (let ply = 0; ply < 30 && !g.over; ply++) {
        const moves = sleepMoves(g);
        if (g.turn > 0) {
          const win = sleepMustWin(g);
          const some = moves.some((m) => {
            const n = applySleepMove(g, m);
            if (n.over) return n.winner === g.current;
            return n.current === g.current ? sleepMustWin(n) : !sleepMustWin(n);
          });
          expect(some, `seed ${seed}, mezzo turno ${ply}`).toBe(win);
          checked++;
          if (g.sleep!.frightened?.length) withFreeze++;
          if (g.sleep!.angryAll) withRage++;
        }
        // si preferiscono gli effetti, per attraversare più situazioni
        const fx = moves.filter((m) => m.steps <= 0);
        const pool = fx.length && rng.next() < 0.5 ? fx : moves;
        g = applySleepMove(g, pool[Math.floor(rng.next() * pool.length)]);
      }
    }
    expect(checked).toBeGreaterThan(100);
    expect(withFreeze).toBeGreaterThan(0);
    expect(withRage).toBeGreaterThan(0);
  }, 300_000);
});
