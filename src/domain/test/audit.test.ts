/**
 * Verifiche matematiche ESAUSTIVE su tutte le 46 656 posizioni possibili.
 * Il report completo è generato da `npm run audit:rules` (docs/game-balance-report.md).
 */
import { describe, expect, it } from 'vitest';
import { NUM_STATES, WIN_CODE, childrenOf, decode, encode, heaps, nimSum } from '../ai/compact';
import { solveTwoPlayer } from '../ai/exactSolver';
import { locksFromOrientations, relativeOrientations } from '../rules/kernel';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe('audit esaustivo del regolamento', () => {
  it('ogni stato non finale ha mosse; ogni mossa consuma scatti di un solo collegamento; nessun lock si rompe', () => {
    for (let c = 1; c < NUM_STATES; c++) {
      const kids = childrenOf(c);
      expect(kids.length).toBe(sum(heaps(c)));
      const h = heaps(c);
      const before = locksFromOrientations(decode(c));
      for (const k of kids) {
        const h2 = heaps(k.child);
        const changed = h.map((x, i) => x - h2[i]).filter((x) => x !== 0);
        expect(changed).toEqual([k.steps]);
        const after = locksFromOrientations(decode(k.child));
        before.forEach((l, i) => l && expect(after[i]).toBe(true));
        // Invariante lock ⇔ d = 0.
        expect(after).toEqual(relativeOrientations(decode(k.child)).map((d) => d === 0));
      }
    }
  });

  it('la durata massima di una partita è la somma degli scatti mancanti (≤ 30)', () => {
    const longest = new Map<number, number>([[WIN_CODE, 0]]);
    const lp = (c: number): number => {
      const hit = longest.get(c);
      if (hit !== undefined) return hit;
      let best = 0;
      for (const k of childrenOf(c)) best = Math.max(best, 1 + lp(k.child));
      longest.set(c, best);
      return best;
    };
    for (let c = 1; c < NUM_STATES; c++) expect(lp(c)).toBe(sum(heaps(c)));
    expect(Math.max(...longest.values())).toBe(30);
  });

  it('teorema di Bouton: a 2 giocatori chi muove vince ⇔ Nim-somma ≠ 0', () => {
    for (let c = 1; c < NUM_STATES; c++) expect(solveTwoPlayer(c).win).toBe(nimSum(c) !== 0);
  });

  it('encode/decode sono inversi', () => {
    for (let c = 0; c < NUM_STATES; c += 13) expect(encode(decode(c))).toBe(c);
  });
});
