/**
 * Valutazione euristica (non esatta) usata dai livelli 2-4.
 *
 * Fatti esatti sfruttati:
 *  - se chi muove ha una mossa che completa il Totem, vince;
 *  - con 2 collegamenti mancanti e nessuna vittoria immediata, qualsiasi mossa
 *    crea esattamente 1 collegamento e lascia al successivo 1 collegamento
 *    mancante: con 1 solo collegamento mancante esiste sempre la vittoria
 *    immediata, quindi chi muove perde.
 * Il resto è stimato con caratteristiche semplici: gruppi, collegamenti mancanti,
 * dimensione dei gruppi e opportunità di fusione.
 */
import { NUM_BLOCKS } from '../model/constants';
import { decode, hasImmediateWin, missingLinks, type CompactRules } from './compact';
import { locksFromOrientations } from '../rules/kernel';

export type PositionClass = 'immediate-win' | 'favorable' | 'neutral' | 'risk' | 'lost';

export interface Features {
  missing: number;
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
      const anchored = start === 0 && locked[0];
      if (!anchored) {
        movable++;
        largest = Math.max(largest, i - start);
      }
      start = i;
    }
  }
  return { missing: missingLinks(code), groups, movableGroups: movable, largestMovable: largest };
}

/** Stima della probabilità di vittoria di chi muove (0..1) con n giocatori. */
export function estimateMoverWin(code: number, n: number, rules: CompactRules): number {
  if (hasImmediateWin(code, rules)) return 0.97;
  const f = features(code);
  if (rules.mustCreateLockPerMove && f.missing === 2) return 0.03;
  // Euristica: più gruppi mobili = più scelte per chi muove; gruppi molto grandi
  // offrono fusioni a catena all'avversario.
  const base = 1 / n;
  const adj = 0.04 * (f.movableGroups - 2) - 0.03 * (f.largestMovable - 2);
  return clamp(base + adj, 0.05, 0.9);
}

/** Vettore di stima relativo a chi muove (v[0] = chi muove). */
export function estimateVector(code: number, n: number, rules: CompactRules): number[] {
  const p = estimateMoverWin(code, n, rules);
  const v = new Array<number>(n).fill((1 - p) / (n - 1));
  v[0] = p;
  // Se chi muove è perso con 2 lock mancanti, vince il successivo.
  if (p <= 0.03 && n > 1) {
    v.fill(0.01);
    v[0] = p;
    v[1] = 1 - p - 0.01 * (n - 2);
  }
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

function clamp(x: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, x));
}
