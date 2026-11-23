/**
 * Nucleo matematico delle regole, su array primitivi.
 *
 * Notazione:
 *   o[i]  = orientamento del blocco in posizione i (0 = in basso), intero 0..5.
 *   d[0]  = o[0] − base           (mod 6)   collegamento L0: Fuoco Sacro ↔ blocco 1
 *   d[i]  = o[i] − o[i−1]         (mod 6)   collegamento Li: blocco i ↔ blocco i+1
 *   Un collegamento è allineato quando d[i] = 0.
 *
 * REGOLAMENTO (blocchi appoggiati):
 *  1. Ruotando un blocco ruotano anche tutti i blocchi sopra, come se fossero
 *     appoggiati: si muovono le posizioni [lo..5], dove lo è il blocco più basso
 *     del gruppo rigido selezionato.
 *  2. Due blocchi allineati diventano solidali (collegamento permanente) e
 *     ruotano solo insieme.
 *  3. Il blocco più basso si blocca sul Fuoco Sacro: il gruppo collegato alla
 *     base non ruota più.
 *  4. Quando un blocco si allinea la rotazione si ferma: non si può ruotare oltre
 *     l'allineamento.
 *
 * Conseguenza matematica: ruotare [lo..5] di uno scatto cambia SOLO d[lo] (+1),
 * perché tutti i blocchi sopra ruotano insieme e i loro allineamenti reciproci
 * restano uguali. Quindi ogni collegamento mancante i è un "mucchio" di
 * h[i] = 6 − d[i] scatti (1..5): una mossa toglie da 1 a h[i] scatti da un solo
 * mucchio e il collegamento si crea quando il mucchio arriva a 0. Vince chi crea
 * l'ultimo collegamento: è esattamente il gioco del Nim (vedi
 * docs/game-balance-report.md), che termina sempre in al più Σh ≤ 30 mosse.
 *
 * Invariante: locked[i] ⇔ d[i] = 0 in ogni stato raggiunto.
 */
import { BASE_ORIENTATION, NUM_BLOCKS, NUM_ORIENTATIONS } from '../model/constants';
import { mod6 } from '../model/orientation';

export function relativeOrientations(o: readonly number[]): number[] {
  const d = new Array<number>(o.length);
  for (let i = 0; i < o.length; i++) {
    d[i] = mod6(o[i] - (i === 0 ? BASE_ORIENTATION : o[i - 1]));
  }
  return d;
}

export function locksFromOrientations(o: readonly number[]): boolean[] {
  return relativeOrientations(o).map((x) => x === 0);
}

/**
 * Estremi [lo, hi] del gruppo rigido che contiene la posizione `index`.
 * Il collegamento Li (i ≥ 1) unisce le posizioni i−1 e i.
 */
export function groupBounds(locked: readonly boolean[], index: number): [number, number] {
  let lo = index;
  while (lo > 0 && locked[lo]) lo--;
  let hi = index;
  while (hi < NUM_BLOCKS - 1 && locked[hi + 1]) hi++;
  return [lo, hi];
}

/** Un gruppo è ancorato se contiene la posizione 0 e L0 è bloccato. */
export function isAnchoredBounds(locked: readonly boolean[], lo: number): boolean {
  return lo === 0 && locked[0];
}

/** Posizioni che ruotano selezionando `index`: il suo gruppo e tutti i blocchi sopra. */
export function movingIndices(locked: readonly boolean[], index: number): number[] {
  const [lo] = groupBounds(locked, index);
  const out: number[] = [];
  for (let k = lo; k < NUM_BLOCKS; k++) out.push(k);
  return out;
}

/**
 * Scatti che mancano all'allineamento del blocco più basso che ruota
 * (h = 6 − d[lo], da 1 a 5). 0 se il gruppo è ancorato al Fuoco Sacro.
 */
export function stepsToAlignment(o: readonly number[], locked: readonly boolean[], index: number): number {
  const [lo] = groupBounds(locked, index);
  if (isAnchoredBounds(locked, lo)) return 0;
  const d = mod6(o[lo] - (lo === 0 ? BASE_ORIENTATION : o[lo - 1]));
  return NUM_ORIENTATIONS - d;
}

export interface KernelStep {
  step: number;
  moved: number[];
  orientations: number[];
  newLinks: number[];
  anchored: boolean;
}

export interface KernelResult {
  steps: KernelStep[];
  orientations: number[];
  locked: boolean[];
  newLinks: number[];
  merges: number;
  anchoredDuringMove: boolean;
  effectiveSteps: number;
}

/**
 * Esegue fino a `steps` scatti orari delle posizioni [lo..5]. La rotazione si
 * ferma all'allineamento (regola 4): il chiamante rifiuta richieste oltre.
 * Si assume che il gruppo selezionato non sia ancorato (verificato dal chiamante).
 */
export function runRotation(orientations: readonly number[], locked: readonly boolean[], index: number, steps: number): KernelResult {
  const o = [...orientations];
  const L = [...locked];
  const moved = movingIndices(L, index);
  const lo = moved[0];
  const trace: KernelStep[] = [];
  const newLinks: number[] = [];
  let anchored = false;
  let s = 0;
  while (s < steps) {
    s++;
    for (const k of moved) o[k] = mod6(o[k] + 1);
    const stepNew: number[] = [];
    const dLow = mod6(o[lo] - (lo === 0 ? BASE_ORIENTATION : o[lo - 1]));
    if (dLow === 0 && !L[lo]) {
      L[lo] = true;
      stepNew.push(lo);
      anchored = lo === 0 || isAnchoredBounds(L, groupBounds(L, lo)[0]);
    }
    newLinks.push(...stepNew);
    trace.push({ step: s, moved, orientations: [...o], newLinks: stepNew, anchored: stepNew.length > 0 && anchored });
    if (stepNew.length) break;
  }
  return {
    steps: trace,
    orientations: o,
    locked: L,
    newLinks,
    // Unione con un gruppo sottostante che a sua volta può ancora ruotare.
    merges: newLinks.length && !anchored ? 1 : 0,
    anchoredDuringMove: anchored,
    effectiveSteps: s,
  };
}

export function allLocked(locked: readonly boolean[]): boolean {
  return locked.every(Boolean);
}
