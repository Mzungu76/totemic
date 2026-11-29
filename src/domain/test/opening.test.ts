import { describe, expect, it } from 'vitest';
import { createRng } from '../model/rng';
import { applySleepMove, canRageAnimal, fearMoves, inOpening, openingLeft, openTurns, sleepMoves, sleepMaxSteps } from '../interlock/sleep';
import { botAnyMove, createTournamentGame } from '../interlock/opening';
import type { IMove, IState } from '../interlock/model';

const rot = (g: IState, pos: number, steps: number) => applySleepMove(g, { pos, steps });
/** Porta la partita al turno 1 (così gli effetti sono permessi). */
const afterFirst = (n: number) => rot(createTournamentGame(n, 0), 0, 1);

describe('variante da torneo: apertura', () => {
  it('parte con tutte le teste a 0, senza limiti sulla prima mossa e senza effetti alla prima mossa', () => {
    const g = createTournamentGame(5, 0);
    expect(g.o).toEqual([0, 0, 0, 0, 0]);
    expect(inOpening(g)).toBe(true);
    expect(openingLeft(g)).toBe(5);
    const mv = sleepMoves(g);
    expect(mv.filter((m) => m.steps > 0)).toHaveLength(5 * 5); // ogni testa, da 1 a 5 scatti
    expect(mv.filter((m) => m.steps <= 0)).toHaveLength(0); // mai alla prima mossa
  });

  it('una testa ruota da sola e in Caos non torna mai a 0° (giro massimo 5)', () => {
    let g = createTournamentGame(4, 0);
    g = rot(g, 2, 4); // testa 2: giro 4, orientamento 4
    expect(g.o).toEqual([0, 0, 4, 0]);
    expect(openTurns(g, 2)).toBe(4);
    expect(sleepMaxSteps(g, 2)).toBe(1); // al massimo fino a 5, mai a 0°
    g = rot(g, 1, 1); // passa il turno
    g = rot(g, 2, 1); // la testa 2 si ferma a 5 scatti
    expect(g.o[2]).toBe(5);
    expect(openTurns(g, 2)).toBe(5);
    expect(sleepMaxSteps(g, 2)).toBe(0);
    expect(() => rot(g, 2, 1)).toThrow();
  });

  it('in Caos nessuna mossa riporta una testa a 0°', () => {
    const g = createTournamentGame(4, 0);
    for (let k = 1; k <= 5; k++) expect(sleepMoves(g).some((m) => m.pos === 0 && m.steps === k)).toBe(true);
    let h = rot(g, 0, 5);
    h = rot(h, 1, 1);
    expect(sleepMoves(h).some((m) => m.pos === 0 && m.steps > 0)).toBe(false);
  });

  it('in Caos non si fa Makoka: nessuna testa può essere a 0° dopo la prima mossa', () => {
    let g = createTournamentGame(3, 0);
    g = rot(g, 0, 5);
    expect(g.over).toBe(false);
    expect(inOpening(g)).toBe(true);
    expect(openingLeft(g)).toBe(2);
  });

  it('quando tutte hanno lasciato il Fuoco si passa alle regole normali (gruppi incollati)', () => {
    let g = createTournamentGame(3, 0);
    g = rot(g, 0, 2); // [2,0,0]
    g = rot(g, 1, 2); // [2,2,0]: 0 e 1 allineate
    expect(inOpening(g)).toBe(true);
    g = rot(g, 2, 3); // [2,2,3]: apertura finita
    expect(inOpening(g)).toBe(false);
    expect(g.over).toBe(false);
    // ora il gruppo {0,1} gira insieme (regole normali): al massimo fino ad allinearsi con la testa 2 (1 scatto)
    const moves = sleepMoves(g).filter((m) => m.steps > 0);
    expect(moves.some((m) => m.pos === 0 && m.steps === 1)).toBe(true);
    expect(moves.some((m) => m.pos === 0 && m.steps === 2)).toBe(false);
    const g2 = applySleepMove(g, { pos: 0, steps: 1 });
    expect(g2.o).toEqual([3, 3, 3]);
    expect(g2.over).toBe(false); // allineate tra loro ma non con il Fuoco
  });

  it('gli effetti si possono usare in apertura (non alla prima mossa)', () => {
    const g = afterFirst(4); // [1,0,0,0], tocca all'altro
    const effects = sleepMoves(g).filter((m) => m.steps <= 0);
    expect(effects.some((m) => m.steps === 0)).toBe(true); // Sonno
    expect(effects.some((m) => m.steps === -1)).toBe(true); // Rabbia
  });

  it('Sonno in apertura: la testa che dorme non gira e si sveglia dopo la mossa dell\'avversario', () => {
    let g = afterFirst(4);
    g = applySleepMove(g, { pos: 2, steps: 0 }); // il giocatore 1 addormenta la testa 2
    expect(g.sleep!.sleeper).toBe(2);
    expect(sleepMoves(g).some((m) => m.steps > 0 && m.pos === 2)).toBe(false);
    g = rot(g, 1, 3);
    expect(g.sleep!.sleeper).toBe(-1);
    expect(sleepMoves(g).some((m) => m.steps > 0 && m.pos === 2)).toBe(true);
  });

  it('Rabbia in apertura: stacca di uno scatto una testa allineata e conta nel giro', () => {
    let g = afterFirst(4); // [1,0,0,0]: tocca al giocatore 1
    expect(canRageAnimal(g, 2)).toBe(true); // allineata con i vicini a 0: si stacca
    g = applySleepMove(g, { pos: 2, steps: -1 });
    expect(g.o).toEqual([1, 0, 1, 0]);
    expect(openTurns(g, 2)).toBe(1);
    expect(g.sleep!.angry).toBe(2);
    // durante la mossa dell'avversario la testa arrabbiata non può chiudere collegamenti: es. la testa 1 non può andare a 1 (si allineerebbe con la 0 e con la 2)
    expect(sleepMoves(g).some((m) => m.pos === 1 && m.steps === 1)).toBe(false);
  });

  it('Rabbia in apertura: non si può staccare una testa che ha già fatto il giro massimo', () => {
    let g = createTournamentGame(4, 0);
    g = rot(g, 0, 5); // [5,0,0,0]
    g = rot(g, 1, 5); // [5,5,0,0]: 0 e 1 allineate, entrambe al giro massimo
    expect(g.o).toEqual([5, 5, 0, 0]);
    expect(openTurns(g, 0)).toBe(5);
    // staccarla di uno scatto la riporterebbe a 0° (giro 6): non è permesso
    expect(canRageAnimal(g, 0)).toBe(false);
  });

  it('Paura in apertura: la testa porta con sé il suo giro', () => {
    let g = createTournamentGame(4, 0);
    g = rot(g, 3, 2); // [0,0,0,2]
    g = rot(g, 1, 1); // [0,1,0,2]
    expect(fearMoves(g).length).toBeGreaterThan(0);
    g = applySleepMove(g, { pos: 3, steps: -2, to: 0 }); // la testa 3 va alla base
    expect(g.o[0]).toBe(2);
    expect(openTurns(g, 0)).toBe(2); // il suo giro l'ha seguita
    expect(openTurns(g, 1)).toBe(0); // la ex base (mai mossa), ora in posto 1
    expect(inOpening(g)).toBe(true);
  });

  it('partite casuali complete: finiscono sempre e non danno mai errori', () => {
    for (const n of [4, 5, 6]) {
      for (let s = 0; s < 150; s++) {
        const rng = createRng(s * 31 + n);
        let g = createTournamentGame(n, (s % 2) as 0 | 1);
        let plies = 0;
        let wasOpen = true;
        while (!g.over && plies < 400) {
          const mv = sleepMoves(g);
          expect(mv.length).toBeGreaterThan(0);
          const m = mv[Math.floor(rng.next() * mv.length)];
          const before = inOpening(g);
          g = applySleepMove(g, m);
          if (!wasOpen) expect(before).toBe(false); // l'apertura finisce una volta sola
          wasOpen = before && inOpening(g);
          if (before) expect(g.over && inOpening({ ...g, over: false })).toBe(false); // niente vincitore in apertura
          plies++;
        }
        expect(g.over).toBe(true);
        expect([0, 1]).toContain(g.winner);
      }
    }
  });

  it('i bot giocano partite intere (apertura compresa) senza errori', () => {
    for (const [n, level, games] of [[4, 0, 40], [5, 1, 20], [6, 2, 10], [4, 3, 3]] as const) {
      for (let s = 0; s < games; s++) {
        const rng = createRng(s + 7);
        let g = createTournamentGame(n, (s % 2) as 0 | 1);
        let plies = 0;
        while (!g.over && plies < 300) {
          const m: IMove = botAnyMove(g, level, () => rng.next());
          expect(sleepMoves(g).some((x) => x.pos === m.pos && x.steps === m.steps && x.to === m.to)).toBe(true);
          g = applySleepMove(g, m);
          plies++;
        }
        expect(g.over).toBe(true);
      }
    }
  });
});
