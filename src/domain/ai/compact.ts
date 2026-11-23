/**
 * Rappresentazione compatta per AI e audit.
 *
 * Lo stato logico dipende solo dagli orientamenti (l'animale dei blocchi non
 * conta per le regole) e, per l'invariante locked ⇔ d = 0, i collegamenti si
 * ricavano dagli orientamenti: ogni posizione è un intero in base 6,
 * code = Σ o[i]·6^i, con 6^6 = 46 656 posizioni. Lo stato vinto è code = 0.
 *
 * Nessuna riduzione per simmetria: la base fissa a 0° e l'ordine dal basso
 * rompono le simmetrie rotazionali e di riflessione.
 */
import { NUM_BLOCKS, NUM_ORIENTATIONS } from '../model/constants';
import type { GameState } from '../model/types';
import { relativeOrientations, runRotation, locksFromOrientations } from '../rules/kernel';

export const NUM_STATES = 6 ** NUM_BLOCKS;
export const WIN_CODE = 0;

export function encode(o: readonly number[]): number {
  let c = 0;
  for (let i = NUM_BLOCKS - 1; i >= 0; i--) c = c * 6 + o[i];
  return c;
}

export function decode(code: number): number[] {
  const o = new Array<number>(NUM_BLOCKS);
  for (let i = 0; i < NUM_BLOCKS; i++) {
    o[i] = code % 6;
    code = Math.floor(code / 6);
  }
  return o;
}

export function stateCode(state: GameState): number {
  return encode(state.blocks.map((b) => b.orientation));
}

/**
 * "Mucchi" del Nim: per ogni collegamento mancante, gli scatti che mancano
 * all'allineamento (6 − d). 0 per i collegamenti già bloccati.
 */
export function heaps(code: number): number[] {
  return relativeOrientations(decode(code)).map((d) => (d === 0 ? 0 : NUM_ORIENTATIONS - d));
}

export function missingLinks(code: number): number {
  return heaps(code).filter((h) => h > 0).length;
}

/** Nim-somma (XOR) dei mucchi: 0 ⇔ chi muove perde con gioco perfetto (2 giocatori). */
export function nimSum(code: number): number {
  return heaps(code).reduce((a, h) => a ^ h, 0);
}

export interface Child {
  /** Posizione del blocco più basso che ruota. */
  index: number;
  steps: number;
  child: number;
  newLocks: number;
  /** Blocchi che ruotano (gruppo + blocchi sopra). */
  groupSize: number;
}

const cache = new Map<number, Child[]>();

/**
 * Tutte le mosse legali da `code`, con lo stesso kernel del motore (nessuna
 * regola duplicata): per ogni collegamento mancante i, da 1 a h[i] scatti.
 */
export function childrenOf(code: number): Child[] {
  const hit = cache.get(code);
  if (hit) return hit;
  const out: Child[] = [];
  if (code !== WIN_CODE) {
    const o = decode(code);
    const locked = locksFromOrientations(o);
    for (let i = 0; i < NUM_BLOCKS; i++) {
      if (locked[i]) continue; // i è il blocco più basso di un gruppo non ancorato
      const h = NUM_ORIENTATIONS - relativeOrientations(o)[i];
      const r = runRotation(o, locked, i, h);
      for (const s of r.steps) {
        out.push({ index: i, steps: s.step, child: encode(s.orientations), newLocks: s.newLinks.length, groupSize: NUM_BLOCKS - i });
      }
    }
  }
  cache.set(code, out);
  return out;
}

export function hasImmediateWin(code: number): boolean {
  return childrenOf(code).some((c) => c.child === WIN_CODE);
}

export function clearCompactCache(): void {
  cache.clear();
}
