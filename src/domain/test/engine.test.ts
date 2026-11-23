import { describe, expect, it } from 'vitest';
import {
  applyMove,
  checkVictory,
  createInitialGame,
  deriveRigidGroups,
  deserializeGame,
  getDistinctLegalMoves,
  getLegalMoves,
  getLockedLinks,
  getRelativeOrientations,
  getStateHash,
  getWinner,
  isGroupAnchored,
  makeRulesConfig,
  mod6,
  normalizeOrientation,
  rotateClockwise,
  serializeGame,
  simulateMove,
  stepsToDegrees,
  stepsToNetDegrees,
  validateMove,
  getAvailableViews,
  orientationToDegrees,
} from '../index';
import { P1, P2, P3, TWO, game, lockIdx, orients } from './helpers';

const FREE = makeRulesConfig({ mustCreateLockPerMove: false });

describe('1. conversione orientamento / rotazione', () => {
  it('ruota in senso orario a scatti di 60°', () => {
    expect(rotateClockwise(0, 1)).toBe(1);
    expect(rotateClockwise(5, 1)).toBe(0);
    expect(rotateClockwise(2, 7)).toBe(3);
    expect(stepsToDegrees(3)).toBe(180);
    expect(stepsToDegrees(30)).toBe(1800);
    expect(stepsToNetDegrees(7)).toBe(60);
    expect(orientationToDegrees(5)).toBe(300);
  });
});

describe('2. modulo 6 e normalizzazione', () => {
  it('normalizza valori negativi e grandi', () => {
    expect(mod6(-1)).toBe(5);
    expect(mod6(-6)).toBe(0);
    expect(mod6(12)).toBe(0);
    expect(mod6(13)).toBe(1);
    expect(normalizeOrientation(7)).toBe(1);
    expect(() => normalizeOrientation(1.5)).toThrow();
  });
});

describe('3. allineamento del blocco inferiore con il Fuoco Sacro', () => {
  it('L0 è bloccato solo se il blocco 0 ha orientamento 0', () => {
    expect(getLockedLinks(game([0, 3, 1, 4, 2, 5]))).toContain(0);
    expect(getLockedLinks(game([1, 3, 1, 4, 2, 5]))).not.toContain(0);
  });
});

describe('4. allineamento relativo tra blocchi consecutivi', () => {
  it('calcola d[i] = o[i] − o[i−1] mod 6', () => {
    const s = game([2, 2, 5, 5, 5, 1]);
    expect(getRelativeOrientations(s)).toEqual([2, 0, 3, 0, 0, 2]);
    expect(getLockedLinks(s)).toEqual([1, 3, 4]);
  });
  it("l'allineamento è relativo: due blocchi a 240° sono allineati tra loro", () => {
    expect(getLockedLinks(game([4, 4, 1, 3, 5, 2]))).toEqual([1]);
  });
});

describe('5. lock iniziali automatici', () => {
  it('riconosce e blocca gli allineamenti presenti al setup', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const s = createInitialGame(seed, TWO);
      const d = getRelativeOrientations(s);
      s.locks.forEach((l, i) => expect(l.locked).toBe(d[i] === 0));
      expect(checkVictory(s)).toBe(false);
    }
  });
});

describe('6. derivazione dei gruppi rigidi', () => {
  it('raggruppa i blocchi consecutivi collegati', () => {
    const s = game([2, 2, 5, 5, 5, 1]);
    const groups = deriveRigidGroups(s);
    expect(groups.map((g) => g.stackIndices)).toEqual([[0, 1], [2, 3, 4], [5]]);
    expect(groups.every((g) => !g.anchored)).toBe(true);
    expect(s.groups).toEqual(groups);
  });
});

describe('7. ancoraggio al Fuoco Sacro', () => {
  it('il gruppo che contiene il blocco 0 con L0 bloccato è ancorato', () => {
    const s = game([0, 0, 3, 3, 1, 2]);
    const groups = deriveRigidGroups(s);
    expect(groups[0]).toMatchObject({ stackIndices: [0, 1], anchored: true });
    expect(isGroupAnchored(s, 'g0-1')).toBe(true);
    expect(isGroupAnchored(s, 'g2-3')).toBe(false);
  });
});

describe('8-9. un blocco collegato non ruota da solo; il gruppo ruota come unità', () => {
  it('selezionare un blocco di un gruppo muove tutto il gruppo', () => {
    // o=[2,2,5,5,5,1]: gruppo [2,3,4] (orso, gufo, bisonte). Si seleziona il gufo.
    const s = game([2, 2, 5, 5, 5, 1]);
    const sim = simulateMove(s, { selectedBlockId: 'owl', steps: 1 });
    expect(sim.selectedGroupStackIndices).toEqual([2, 3, 4]);
    expect(sim.trace[0].movedStackIndices).toEqual([2, 3, 4]);
    // 1 scatto: d[5] = 1 − 0 = 1 ≠ 0, d[2] = 0 − 2 = 4: nessun lock → mossa non valida in MVP.
    expect(sim.validation.valid).toBe(false);
    // 2 scatti: o5−o4 = 1 − 1 = 0 → il puma si aggancia sopra al gruppo.
    const next = applyMove(s, { selectedBlockId: 'owl', steps: 2 });
    expect(orients(next)).toEqual([2, 2, 1, 1, 1, 1]);
    expect(lockIdx(next)).toEqual([1, 3, 4, 5]);
  });
});

describe('10. fusione di due gruppi durante una rotazione', () => {
  it('il gruppo mobile si unisce al gruppo adiacente e ruota insieme per gli scatti restanti', () => {
    // d = [3,4,3,2,2,3]. Si ruota il lupo (posizione 1) di 4 scatti.
    const s = game([3, 1, 4, 0, 2, 5]);
    const sim = simulateMove(s, { selectedBlockId: 'wolf', steps: 4 });
    expect(sim.validation.valid).toBe(true);
    expect(sim.trace.map((t) => t.movedStackIndices)).toEqual([[1], [1], [0, 1], [0, 1, 2]]);
    expect(sim.trace.map((t) => t.newLinks)).toEqual([[], [1], [2], []]);
    expect(sim.finalOrientations).toEqual([5, 5, 5, 0, 2, 5]);
    expect(sim.merges).toBe(2);
    const next = applyMove(s, { selectedBlockId: 'wolf', steps: 4 });
    expect(deriveRigidGroups(next).map((g) => g.stackIndices)).toEqual([[0, 1, 2], [3], [4], [5]]);
  });
});

describe('11. stop automatico quando il gruppo si ancora alla base', () => {
  it('la rotazione termina all’ancoraggio anche se erano richiesti più scatti', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    const sim = simulateMove(s, { selectedBlockId: 'wolf', steps: 30 });
    expect(sim.effectiveSteps).toBe(5);
    expect(sim.trace[4].anchored).toBe(true);
    // Allo scatto 5 il gruppo [0..2] arriva a 0: si ancora e aggancia anche il gufo (o=0).
    expect(sim.finalOrientations).toEqual([0, 0, 0, 0, 2, 5]);
    expect(sim.newLocks.sort()).toEqual([0, 1, 2, 3]);
    expect(sim.victory).toBe(false);
  });
});

describe('12. vittoria quando tutti e sei i blocchi sono collegati', () => {
  it('vince il giocatore che completa il Totem con una sola mossa', () => {
    const s = game([1, 1, 1, 1, 1, 1]);
    expect(deriveRigidGroups(s)).toHaveLength(1);
    const next = applyMove(s, { selectedBlockId: 'puma', steps: 30 });
    expect(next.moveHistory[0].move.effectiveSteps).toBe(5);
    expect(checkVictory(next)).toBe(true);
    expect(next.status).toBe('won');
    expect(getWinner(next)).toBe(P1.id);
    expect(next.currentPlayerIndex).toBe(0);
    expect(getLegalMoves(next)).toEqual([]);
    expect(validateMove(next, { selectedBlockId: 'puma', steps: 1 })).toMatchObject({ valid: false, code: 'game-over' });
  });
  it('una mossa può collegare in successione tutti i gruppi alla base', () => {
    // d = [1,1,1,1,1,1]: l'aquila ruota e a ogni scatto raccoglie il blocco sopra;
    // al 5° scatto il gruppo arriva a 0° e si ancora con il puma: Totem completo.
    const s = game([1, 2, 3, 4, 5, 0]);
    const sim = simulateMove(s, { selectedBlockId: 'eagle', steps: 30 });
    expect(sim.victory).toBe(true);
    expect(sim.effectiveSteps).toBe(5);
  });
});

describe('13. un lock non si rompe mai', () => {
  it('i collegamenti non diminuiscono mai in partite casuali', () => {
    for (let seed = 1; seed <= 200; seed++) {
      let s = createInitialGame(seed, [P1, P2, P3]);
      let prev = lockIdx(s);
      let guard = 0;
      while (s.status === 'playing' && guard++ < 20) {
        const moves = getLegalMoves(s);
        const m = moves[(seed * 7 + guard) % moves.length];
        s = applyMove(s, m);
        const now = lockIdx(s);
        expect(prev.every((i) => now.includes(i))).toBe(true);
        expect(now.length).toBeGreaterThan(prev.length);
        prev = now;
      }
      expect(s.status).toBe('won');
    }
  });
});

describe('14. il gruppo ancorato non può ruotare', () => {
  it('rifiuta la rotazione di un blocco ancorato', () => {
    const s = game([0, 0, 3, 3, 1, 2]);
    expect(validateMove(s, { selectedBlockId: 'eagle', steps: 1 })).toMatchObject({ code: 'anchored-group' });
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 3 })).toMatchObject({ code: 'anchored-group' });
    expect(() => applyMove(s, { selectedBlockId: 'wolf', steps: 3 })).toThrow();
    expect(getLegalMoves(s).some((m) => m.groupStackIndices.includes(0))).toBe(false);
  });
});

describe('15. scatti fuori intervallo', () => {
  it('rifiuta 0, valori negativi, non interi e più di 30 scatti', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    for (const steps of [0, -1, 31, 100, 2.5, Number.NaN]) {
      expect(validateMove(s, { selectedBlockId: 'wolf', steps })).toMatchObject({ code: 'invalid-steps' });
    }
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 30 }).valid).toBe(true);
    expect(validateMove(s, { selectedBlockId: 'nessuno', steps: 1 })).toMatchObject({ code: 'unknown-block' });
  });
});

describe('16. obbligo di almeno un nuovo lock (modalità MVP)', () => {
  it('una rotazione senza nuovi collegamenti è rifiutata prima di essere applicata', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 1 })).toMatchObject({ code: 'no-new-lock' });
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 2 }).valid).toBe(true);
    for (const m of getLegalMoves(s)) expect(m.newLocks.length).toBeGreaterThan(0);
  });
  it('con mustCreateLockPerMove=false la stessa mossa è consentita, ma non un giro completo a vuoto', () => {
    const s = game([3, 1, 4, 0, 2, 5], FREE);
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 1 }).valid).toBe(true);
    // Il puma (posizione 5): d5 = 3 → si aggancia dopo 3 scatti. Senza lock, 6 scatti
    // sarebbero un giro completo: ma il lock arriva prima, quindi resta valida.
    expect(validateMove(s, { selectedBlockId: 'puma', steps: 6 }).valid).toBe(true);
  });
  it('un giro completo di 360° senza nuovi collegamenti non può esistere', () => {
    // Il collegamento sotto un gruppo mobile aumenta di 1 a ogni scatto e si allinea
    // entro 5 scatti: 6 scatti creano sempre almeno un collegamento.
    for (let seed = 0; seed < 300; seed++) {
      const s = createInitialGame(seed, TWO, FREE);
      for (const g of deriveRigidGroups(s).filter((x) => !x.anchored)) {
        const sim = simulateMove(s, { selectedBlockId: g.blockIds[0], steps: 6 });
        expect(sim.newLocks.length).toBeGreaterThan(0);
        expect(sim.validation.valid).toBe(true);
      }
    }
  });
});

describe('17. riproducibilità del setup a parità di seed', () => {
  it('stesso seed → stessa configurazione e stesso primo giocatore', () => {
    const a = createInitialGame(12345, TWO);
    const b = createInitialGame(12345, TWO);
    expect(a).toEqual(b);
    expect(getStateHash(a)).toBe(getStateHash(b));
    const c = createInitialGame(54321, TWO);
    expect(orients(c).join() + c.blocks.map((x) => x.blockId).join()).not.toBe(
      orients(a).join() + a.blocks.map((x) => x.blockId).join(),
    );
  });
  it('ogni seed produce sei blocchi con animali distinti', () => {
    for (let seed = 0; seed < 100; seed++) {
      const s = createInitialGame(seed, TWO);
      expect(new Set(s.blocks.map((b) => b.blockId)).size).toBe(6);
      expect(s.blocks.every((b) => b.orientation >= 0 && b.orientation <= 5)).toBe(true);
    }
  });
});

describe('immutabilità, turni e serializzazione', () => {
  it('applyMove non modifica lo stato precedente e passa il turno', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    const before = serializeGame(s);
    const next = applyMove(s, { selectedBlockId: 'wolf', steps: 2 });
    expect(serializeGame(s)).toBe(before);
    expect(Object.isFrozen(s)).toBe(true);
    expect(Object.isFrozen(s.blocks[0])).toBe(true);
    expect(next.currentPlayerIndex).toBe(1);
    expect(next.moveHistory).toHaveLength(1);
    expect(next.moveHistory[0].playerId).toBe(P1.id);
  });
  it('serializza e deserializza una partita', () => {
    let s = createInitialGame(99, [P1, P2, P3]);
    s = applyMove(s, getLegalMoves(s)[0]);
    const back = deserializeGame(serializeGame(s));
    expect(back).toEqual(s);
    expect(() => deserializeGame('{"kind":"altro"}')).toThrow();
  });
  it('rifiuta un salvataggio con un lock incoerente', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    const raw = JSON.parse(serializeGame(s));
    raw.data.locks[2].locked = true;
    expect(() => deserializeGame(JSON.stringify(raw))).toThrow();
  });
  it('rifiuta un numero di giocatori fuori intervallo', () => {
    expect(() => createInitialGame(1, [P1])).toThrow();
    const seven = Array.from({ length: 7 }, (_, i) => ({ ...P1, id: `p${i}` }));
    expect(() => createInitialGame(1, seven)).toThrow();
  });
  it('espone sei viste predefinite', () => {
    expect(getAvailableViews().map((v) => v.id)).toEqual(['front', 'back', 'left', 'right', 'top', 'iso']);
  });
  it('getDistinctLegalMoves elimina gli esiti duplicati', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    const all = getLegalMoves(s);
    const distinct = getDistinctLegalMoves(s);
    expect(new Set(distinct.map((m) => m.resultKey)).size).toBe(distinct.length);
    expect(new Set(all.map((m) => m.resultKey)).size).toBe(distinct.length);
  });
  it('turno a rotazione con tre giocatori', () => {
    let s = game([3, 1, 4, 0, 2, 5], undefined, [P1, P2, P3]);
    s = applyMove(s, { selectedBlockId: 'wolf', steps: 2 });
    expect(s.currentPlayerIndex).toBe(1);
    s = applyMove(s, getLegalMoves(s)[0]);
    if (s.status === 'playing') expect(s.currentPlayerIndex).toBe(2);
  });
});
