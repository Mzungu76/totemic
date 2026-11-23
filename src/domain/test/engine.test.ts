import { describe, expect, it } from 'vitest';
import {
  applyMove,
  checkVictory,
  chooseFirstPlayer,
  createInitialGame,
  deriveRigidGroups,
  deserializeGame,
  getAvailableViews,
  getLegalMoves,
  getLockedLinks,
  getRelativeOrientations,
  getStateHash,
  getWinner,
  isGroupAnchored,
  mod6,
  normalizeOrientation,
  orientationToDegrees,
  rotateClockwise,
  serializeGame,
  simulateMove,
  stepsToDegrees,
  stepsToNetDegrees,
  validateMove,
} from '../index';
import { P1, P2, P3, TWO, game, lockIdx, orients } from './helpers';

describe('1. conversione orientamento / rotazione', () => {
  it('ruota in senso orario a scatti di 60°', () => {
    expect(rotateClockwise(0, 1)).toBe(1);
    expect(rotateClockwise(5, 1)).toBe(0);
    expect(rotateClockwise(2, 7)).toBe(3);
    expect(stepsToDegrees(3)).toBe(180);
    expect(stepsToNetDegrees(7)).toBe(60);
    expect(orientationToDegrees(5)).toBe(300);
  });
});

describe('2. modulo 6 e normalizzazione', () => {
  it('normalizza valori negativi e grandi', () => {
    expect(mod6(-1)).toBe(5);
    expect(mod6(-6)).toBe(0);
    expect(mod6(13)).toBe(1);
    expect(normalizeOrientation(7)).toBe(1);
    expect(() => normalizeOrientation(1.5)).toThrow();
  });
});

describe('3. allineamento del blocco inferiore con il Fuoco Sacro', () => {
  it('L0 è bloccato solo se il blocco 1 ha orientamento 0', () => {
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
    expect(deriveRigidGroups(s).map((g) => g.stackIndices)).toEqual([[0, 1], [2, 3, 4], [5]]);
    expect(s.groups).toEqual(deriveRigidGroups(s));
  });
});

describe('7. ancoraggio al Fuoco Sacro', () => {
  it('il gruppo che contiene il blocco 1 con L0 bloccato è ancorato', () => {
    const s = game([0, 0, 3, 3, 1, 2]);
    expect(deriveRigidGroups(s)[0]).toMatchObject({ stackIndices: [0, 1], anchored: true });
    expect(isGroupAnchored(s, 'g0-1')).toBe(true);
    expect(isGroupAnchored(s, 'g2-3')).toBe(false);
  });
});

describe('regola 1: i blocchi sopra sono appoggiati e ruotano insieme', () => {
  it('ruotando un blocco ruotano anche tutti i blocchi sopra, quelli sotto restano fermi', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    const sim = simulateMove(s, { selectedBlockId: 'bear', steps: 1 }); // orso = blocco 3
    expect(sim.selectedGroupStackIndices).toEqual([2, 3, 4, 5]);
    expect(sim.finalOrientations).toEqual([3, 1, 5, 1, 3, 0]);
  });
  it('una mossa cambia solo il collegamento sotto il blocco ruotato', () => {
    for (let seed = 0; seed < 200; seed++) {
      const s = createInitialGame(seed, TWO);
      const before = getRelativeOrientations(s);
      for (const m of getLegalMoves(s)) {
        const after = getRelativeOrientations(applyMove(s, m));
        const lo = m.groupStackIndices[0];
        after.forEach((d, i) => (i === lo ? expect(d).toBe(mod6(before[i] + m.steps)) : expect(d).toBe(before[i])));
      }
    }
  });
});

describe('8-9. un blocco collegato non ruota da solo; il gruppo ruota come unità con i blocchi sopra', () => {
  it('toccare un blocco di un gruppo muove tutto il gruppo e i blocchi sopra', () => {
    const s = game([2, 2, 5, 5, 5, 1]); // gruppi [1,2] [3,4,5] [6]
    expect(simulateMove(s, { selectedBlockId: 'wolf', steps: 1 }).selectedGroupStackIndices).toEqual([0, 1, 2, 3, 4, 5]);
    expect(simulateMove(s, { selectedBlockId: 'owl', steps: 1 }).selectedGroupStackIndices).toEqual([2, 3, 4, 5]);
    expect(simulateMove(s, { selectedBlockId: 'puma', steps: 1 }).selectedGroupStackIndices).toEqual([5]);
  });
});

describe('10. due gruppi diventano solidali quando si allineano', () => {
  it('il gruppo 3-4-5 si allinea con il gruppo 1-2 e diventano un unico gruppo', () => {
    // d[2] = 3: mancano 3 scatti all'allineamento del blocco 3 con il blocco 2.
    const s = game([2, 2, 5, 5, 5, 1]);
    const next = applyMove(s, { selectedBlockId: 'owl', steps: 3 });
    expect(orients(next)).toEqual([2, 2, 2, 2, 2, 4]);
    expect(lockIdx(next)).toEqual([1, 2, 3, 4]);
    expect(deriveRigidGroups(next).map((g) => g.stackIndices)).toEqual([[0, 1, 2, 3, 4], [5]]);
    expect(next.moveHistory[0].move.merges).toBe(1);
  });
});

describe('11. regola 4: la rotazione si ferma all’allineamento', () => {
  it('non si può ruotare oltre l’allineamento; ci si può fermare prima', () => {
    const s = game([2, 2, 5, 5, 5, 1]);
    expect(validateMove(s, { selectedBlockId: 'owl', steps: 4 })).toMatchObject({ valid: false, code: 'beyond-alignment' });
    expect(simulateMove(s, { selectedBlockId: 'owl', steps: 4 }).maxSteps).toBe(3);
    const partial = applyMove(s, { selectedBlockId: 'owl', steps: 2 });
    expect(partial.moveHistory[0].move.newLocks).toEqual([]);
    expect(lockIdx(partial)).toEqual([1, 3, 4]);
    expect(() => applyMove(s, { selectedBlockId: 'owl', steps: 5 })).toThrow();
  });
});

describe('12. vittoria quando tutti e sei i blocchi sono collegati', () => {
  it('vince chi crea l’ultimo collegamento', () => {
    const s = game([0, 0, 0, 0, 0, 4]);
    const next = applyMove(s, { selectedBlockId: 'puma', steps: 2 });
    expect(checkVictory(next)).toBe(true);
    expect(next.status).toBe('won');
    expect(getWinner(next)).toBe(P1.id);
    expect(getLegalMoves(next)).toEqual([]);
    expect(validateMove(next, { selectedBlockId: 'puma', steps: 1 })).toMatchObject({ code: 'game-over' });
  });
  it('un unico gruppo non ancorato si completa allineandosi al Fuoco Sacro', () => {
    const s = game([1, 1, 1, 1, 1, 1]);
    expect(simulateMove(s, { selectedBlockId: 'bison', steps: 5 })).toMatchObject({ victory: true, effectiveSteps: 5 });
  });
});

describe('13. un lock non si rompe mai e la partita termina sempre', () => {
  it('collegamenti monotoni e scatti mancanti in calo a ogni mossa (partite casuali)', () => {
    for (let seed = 1; seed <= 200; seed++) {
      let s = createInitialGame(seed, [P1, P2, P3]);
      let prev = lockIdx(s);
      let remaining = getRelativeOrientations(s).reduce((a, d) => a + (d ? 6 - d : 0), 0);
      let guard = 0;
      while (s.status === 'playing') {
        expect(guard++).toBeLessThan(31);
        const moves = getLegalMoves(s);
        s = applyMove(s, moves[(seed * 7 + guard) % moves.length]);
        const now = lockIdx(s);
        expect(prev.every((i) => now.includes(i))).toBe(true);
        const rem = getRelativeOrientations(s).reduce((a, d) => a + (d ? 6 - d : 0), 0);
        expect(rem).toBeLessThan(remaining);
        remaining = rem;
        prev = now;
      }
      expect(s.status).toBe('won');
    }
  });
});

describe('14. il gruppo ancorato non può ruotare', () => {
  it('rifiuta la rotazione di un blocco bloccato sul Fuoco Sacro', () => {
    const s = game([0, 0, 3, 3, 1, 2]);
    expect(validateMove(s, { selectedBlockId: 'eagle', steps: 1 })).toMatchObject({ code: 'anchored-group' });
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 1 })).toMatchObject({ code: 'anchored-group' });
    expect(getLegalMoves(s).some((m) => m.groupStackIndices[0] < 2)).toBe(false);
  });
});

describe('15. scatti fuori intervallo', () => {
  it('rifiuta 0, negativi, non interi e più di 5 scatti', () => {
    const s = game([1, 1, 1, 1, 1, 1]);
    for (const steps of [0, -1, 6, 30, 2.5, Number.NaN]) {
      expect(validateMove(s, { selectedBlockId: 'wolf', steps })).toMatchObject({ code: 'invalid-steps' });
    }
    expect(validateMove(s, { selectedBlockId: 'wolf', steps: 5 }).valid).toBe(true);
    expect(validateMove(s, { selectedBlockId: 'nessuno', steps: 1 })).toMatchObject({ code: 'unknown-block' });
  });
});

describe('16. mosse legali', () => {
  it('per ogni collegamento mancante, da 1 scatto fino all’allineamento; tutte distinte', () => {
    const s = game([2, 2, 5, 5, 5, 1]); // mancanti: L0 (4 scatti), L2 (3), L5 (4)
    const moves = getLegalMoves(s);
    expect(moves).toHaveLength(4 + 3 + 4);
    expect(new Set(moves.map((m) => m.resultKey)).size).toBe(moves.length);
    for (const m of moves) expect(validateMove(s, m).valid).toBe(true);
  });
});

describe('17. riproducibilità del setup a parità di seed', () => {
  it('stesso seed → stessa configurazione e stesso primo giocatore', () => {
    const a = createInitialGame(12345, TWO);
    expect(createInitialGame(12345, TWO)).toEqual(a);
    const c = createInitialGame(54321, TWO);
    expect(orients(c).join() + c.blocks.map((x) => x.blockId).join()).not.toBe(orients(a).join() + a.blocks.map((x) => x.blockId).join());
  });
  it('ogni seed produce sei blocchi con animali distinti', () => {
    for (let seed = 0; seed < 100; seed++) {
      const s = createInitialGame(seed, TWO);
      expect(new Set(s.blocks.map((b) => b.blockId)).size).toBe(6);
    }
  });
});

describe('immutabilità, turni e serializzazione', () => {
  it('applyMove non modifica lo stato precedente e passa il turno', () => {
    const s = game([3, 1, 4, 0, 2, 5]);
    const before = serializeGame(s);
    const next = applyMove(s, { selectedBlockId: 'wolf', steps: 2 });
    expect(serializeGame(s)).toBe(before);
    expect(Object.isFrozen(s.blocks[0])).toBe(true);
    expect(next.currentPlayerIndex).toBe(1);
    expect(next.moveHistory[0].playerId).toBe(P1.id);
  });
  it('serializza e deserializza; rifiuta salvataggi incoerenti o del vecchio regolamento', () => {
    let s = createInitialGame(99, [P1, P2, P3]);
    s = applyMove(s, getLegalMoves(s)[0]);
    expect(deserializeGame(serializeGame(s))).toEqual(s);
    const raw = JSON.parse(serializeGame(game([3, 1, 4, 0, 2, 5])));
    raw.data.locks[2].locked = true;
    expect(() => deserializeGame(JSON.stringify(raw))).toThrow();
    raw.data.version = 1;
    expect(() => deserializeGame(JSON.stringify(raw))).toThrow(/Versione/);
  });
  it('rifiuta un numero di giocatori fuori intervallo', () => {
    expect(() => createInitialGame(1, [P1])).toThrow();
    expect(() => createInitialGame(1, Array.from({ length: 7 }, (_, i) => ({ ...P1, id: `p${i}` })))).toThrow();
  });
  it('espone sei viste predefinite e l’hash dipende dal giocatore di turno', () => {
    expect(getAvailableViews().map((v) => v.id)).toEqual(['front', 'back', 'left', 'right', 'top', 'iso']);
    expect(getStateHash(game([1, 2, 3, 4, 5, 0]))).not.toBe(getStateHash(applyMove(game([1, 2, 3, 4, 5, 0]), { selectedBlockId: 'puma', steps: 1 })));
  });
});

describe('il secondo giocatore sceglie chi inizia', () => {
  it('con chooseStart nessuna mossa è ammessa finché non si sceglie', () => {
    const s = createInitialGame(5, [P1, P2, P3], undefined, { chooseStart: true });
    expect(s.startChosen).toBe(false);
    expect(s.chooserIndex).toBe(1);
    expect(getLegalMoves(s)).toEqual([]);
    expect(validateMove(s, { selectedBlockId: s.blocks[0].blockId, steps: 1 })).toMatchObject({ code: 'start-not-chosen' });
    expect(() => applyMove(s, { selectedBlockId: s.blocks[0].blockId, steps: 1 })).toThrow();
  });
  it('chooseFirstPlayer imposta il primo giocatore, una sola volta, senza toccare il Totem', () => {
    const s = createInitialGame(5, [P1, P2, P3], undefined, { chooseStart: true });
    const t = chooseFirstPlayer(s, 2);
    expect(t.startChosen).toBe(true);
    expect(t.currentPlayerIndex).toBe(2);
    expect(t.firstPlayerIndex).toBe(2);
    expect(orients(t)).toEqual(orients(s));
    expect(getLegalMoves(t).length).toBeGreaterThan(0);
    expect(() => chooseFirstPlayer(t, 0)).toThrow(/già/);
    expect(() => chooseFirstPlayer(s, 3)).toThrow();
    expect(applyMove(t, getLegalMoves(t)[0]).currentPlayerIndex).toBe(0);
  });
  it('si serializza e il default (senza scelta) sorteggia il primo giocatore', () => {
    const s = createInitialGame(8, TWO, undefined, { chooseStart: true });
    expect(deserializeGame(serializeGame(s))).toEqual(s);
    expect(createInitialGame(8, TWO).startChosen).toBe(true);
  });
});
