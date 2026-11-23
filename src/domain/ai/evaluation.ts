/**
 * Valutazione euristica (non esatta) dei livelli 2-4. Non usa la Nim-somma:
 * quella è conoscenza perfetta, riservata al solver del livello 5.
 * Fatti esatti usati: con un solo collegamento mancante chi muove vince subito.
 */
import { NUM_BLOCKS } from '../model/constants';
import { decode, hasImmediateWin, heaps, missingLinks } from './compact';
import { locksFromOrientations } from '../rules/kernel';

export type PositionClass = 'immediate-win' | 'favorable' | 'neutral' | 'risk' | 'lost';

export interface Features {
  missing: number;
  /** Scatti totali ancora necessari. */
  stepsLeft: number;
  groups: number;
  movableGroups: number;
  largestMovable: number;
}

export function features(code: number): Features {
  const locked = locksFromOrientations(decode(code));
  let groups = 0;
  let movable = 0;
  let largest = 0;
  let start = 0;
  for (let i = 1; i <= NUM_BLOCKS; i++) {
    if (i === NUM_BLOCKS || !locked[i]) {
      groups++;
      if (!(start === 0 && locked[0])) {
        movable++;
        largest = Math.max(largest, i - start);
      }
      start = i;
    }
  }
  return { missing: missingLinks(code), stepsLeft: heaps(code).reduce((a, b) => a + b, 0), groups, movableGroups: movable, largestMovable: largest };
}

/** Stima della probabilità di vittoria di chi muove (0..1) con n giocatori. */
export function estimateMoverWin(code: number, n: number): number {
  if (hasImmediateWin(code)) return 0.97;
  const f = features(code);
  // Euristica: con molti collegamenti aperti chi muove ha più controllo sul ritmo;
  // con pochi scatti rimasti la partita è vicina a decidersi per il successivo.
  const adj = 0.03 * (f.missing - 3) + (f.stepsLeft <= 3 ? -0.05 : 0);
  return Math.max(0.05, Math.min(0.9, 1 / n + adj));
}

export function estimateVector(code: number, n: number): number[] {
  const p = estimateMoverWin(code, n);
  const v = new Array<number>(n).fill((1 - p) / (n - 1));
  v[0] = p;
  return v;
}

export function classify(winProb: number, n: number, immediate: boolean): PositionClass {
  if (immediate) return 'immediate-win';
  const fair = 1 / n;
  if (winProb >= 0.999) return 'favorable';
  if (winProb <= 0.001) return 'lost';
  if (winProb > fair + 0.1) return 'favorable';
  if (winProb < fair - 0.1) return 'risk';
  return 'neutral';
}
