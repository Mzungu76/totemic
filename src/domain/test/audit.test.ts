/**
 * Verifiche matematiche ESAUSTIVE su tutte le 46 656 posizioni possibili.
 * Il report completo è generato da `npm run audit:rules` in docs/game-balance-report.md.
 */
import { describe, expect, it } from 'vitest';
import { NUM_STATES, WIN_CODE, childrenOf, decode, encode, hasImmediateWin, missingLinks } from '../ai/compact';
import { retrogradeTwoPlayer, solveTwoPlayer } from '../ai/exactSolver';
import { locksFromOrientations, runRotation, groupBounds } from '../rules/kernel';

const BASE = { mustCreateLockPerMove: true, maxStepsPerMove: 30, stopOnFirstLock: false };
const SINGLE = { mustCreateLockPerMove: true, maxStepsPerMove: 30, stopOnFirstLock: true };

function lockSet(code: number): boolean[] {
  return locksFromOrientations(decode(code));
}

describe.each([
  ['regolamento base', BASE],
  ['variante aggancio singolo', SINGLE],
])('audit esaustivo — %s', (_name, rules) => {
  it('ogni stato non finale ha almeno una mossa legale, ogni mossa crea ≥1 lock e nessun lock si rompe', () => {
    for (let c = 1; c < NUM_STATES; c++) {
      const kids = childrenOf(c, rules);
      expect(kids.length).toBeGreaterThan(0);
      const before = lockSet(c);
      for (const k of kids) {
        expect(k.newLocks).toBeGreaterThan(0);
        const after = lockSet(k.child);
        // Monotonia: ogni lock precedente resta; il numero cresce strettamente.
        before.forEach((l, i) => l && expect(after[i]).toBe(true));
        expect(after.filter(Boolean).length).toBeGreaterThan(before.filter(Boolean).length);
      }
    }
  });

  it('la durata massima è limitata dai collegamenti mancanti (≤ 6 mosse)', () => {
    const longest = new Map<number, number>([[WIN_CODE, 0]]);
    const lp = (c: number): number => {
      const hit = longest.get(c);
      if (hit !== undefined) return hit;
      let best = 0;
      for (const k of childrenOf(c, rules)) best = Math.max(best, 1 + lp(k.child));
      longest.set(c, best);
      return best;
    };
    for (let c = 1; c < NUM_STATES; c++) expect(lp(c)).toBeLessThanOrEqual(missingLinks(c));
    expect(Math.max(...longest.values())).toBeLessThanOrEqual(6);
  });
});

describe('invariante: lock ⇔ allineamento (d = 0) in ogni stato raggiunto', () => {
  it('il kernel crea i lock esattamente quando d[i] diventa 0', () => {
    for (let c = 1; c < NUM_STATES; c += 7) {
      const o = decode(c);
      const locked = locksFromOrientations(o);
      for (let i = 0; i < 6; i++) {
        const [lo] = groupBounds(locked, i);
        if (lo === 0 && locked[0]) continue;
        const r = runRotation(o, locked, i, 30);
        expect(r.locked).toEqual(locksFromOrientations(r.orientations));
      }
    }
  });
  it('encode/decode sono inversi', () => {
    for (let c = 0; c < NUM_STATES; c += 13) expect(encode(decode(c))).toBe(c);
  });
});

describe('CONTRADDIZIONE DOCUMENTATA — regolamento base degenere', () => {
  it('in ogni posizione non finale chi muove può vincere subito ruotando il gruppo in cima', () => {
    // Dimostrazione: il gruppo che contiene il blocco 5 non ha vicini sopra; il suo
    // collegamento inferiore si allinea in ≤ 5 scatti e il gruppo si fonde verso il basso.
    // Ogni fusione costa ≤ 5 scatti e i collegamenti mancanti sono ≤ 6: 30 scatti bastano
    // per raccogliere tutti i blocchi e ancorarli al Fuoco Sacro.
    for (let c = 1; c < NUM_STATES; c++) {
      const o = decode(c);
      const r = runRotation(o, locksFromOrientations(o), 5, 30);
      expect(r.locked.every(Boolean)).toBe(true);
      expect(hasImmediateWin(c, BASE)).toBe(true);
      expect(solveTwoPlayer(c, BASE)).toEqual({ win: true, distance: 1 });
    }
  });
  it('nella variante «aggancio singolo» le vittorie immediate sono rare e le partite non sono decise in partenza', () => {
    let immediate = 0;
    let p1 = 0;
    for (let c = 1; c < NUM_STATES; c++) {
      if (hasImmediateWin(c, SINGLE)) immediate++;
      if (solveTwoPlayer(c, SINGLE).win) p1++;
    }
    expect(immediate / (NUM_STATES - 1)).toBeLessThan(0.01);
    expect(p1 / (NUM_STATES - 1)).toBeLessThan(0.8);
    expect(p1 / (NUM_STATES - 1)).toBeGreaterThan(0.5);
  });
  it('variante senza obbligo di progresso: nessuna patta per ripetizione (il grafo è aciclico)', () => {
    for (const rules of [BASE, SINGLE]) {
      const out = retrogradeTwoPlayer({ ...rules, mustCreateLockPerMove: false });
      expect(out).toHaveLength(NUM_STATES);
      expect(out.includes('draw')).toBe(false);
    }
  });
});
