/**
 * Nucleo matematico delle regole, su array primitivi.
 *
 * Notazione:
 *   o[i]  = orientamento del blocco in posizione i (0 = in basso), intero 0..5.
 *   d[0]  = o[0] − base           (mod 6)   collegamento L0: Fuoco Sacro ↔ blocco 0
 *   d[i]  = o[i] − o[i−1]         (mod 6)   collegamento Li: blocco i−1 ↔ blocco i
 *   Un collegamento è allineato quando d[i] = 0.
 *
 * Ruotare di uno scatto il gruppo rigido [lo..hi] incrementa tutti gli o[k] del
 * gruppo. Effetto sui collegamenti:
 *   d[lo]   += 1   (collegamento sotto il gruppo)
 *   d[hi+1] −= 1   (collegamento sopra il gruppo, se esiste)
 * I collegamenti interni restano 0 e quelli esterni non cambiano. Per questo
 * solo i due collegamenti di confine possono allinearsi durante uno scatto.
 *
 * Il collegamento sotto un gruppo non ancorato si allinea in al più 5 scatti
 * (d passa per tutti i residui), quindi ogni gruppo mobile può sempre creare un
 * nuovo collegamento: con la regola di progressione non esistono stalli.
 *
 * Invariante: in ogni stato raggiunto, locked[i] ⇔ d[i] = 0. I collegamenti
 * vengono creati appena l'allineamento si verifica (anche al setup), e un
 * collegamento bloccato resta a 0 perché i suoi due lati ruotano sempre insieme.
 */
import { BASE_ORIENTATION, NUM_BLOCKS } from '../model/constants';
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
  /** Scatti eseguiti (≤ richiesti: la rotazione si ferma all'ancoraggio). */
  effectiveSteps: number;
}

/**
 * Esegue fino a `steps` scatti orari del gruppo che contiene `index`.
 * Si assume che il gruppo di partenza non sia ancorato (verificato dal chiamante).
 * Ogni scatto: ruota, rileva nuovi allineamenti ai confini, fonde i gruppi,
 * e si ferma subito se il gruppo mobile si collega al Fuoco Sacro.
 */
export function runRotation(
  orientations: readonly number[],
  locked: readonly boolean[],
  index: number,
  steps: number,
  stopOnFirstLock = false,
): KernelResult {
  const o = [...orientations];
  const L = [...locked];
  let [lo, hi] = groupBounds(L, index);
  const trace: KernelStep[] = [];
  const newLinks: number[] = [];
  let merges = 0;
  let anchored = false;
  let s = 0;
  while (s < steps) {
    s++;
    const moved: number[] = [];
    for (let k = lo; k <= hi; k++) {
      o[k] = mod6(o[k] + 1);
      moved.push(k);
    }
    const stepNew: number[] = [];
    const dLow = mod6(o[lo] - (lo === 0 ? BASE_ORIENTATION : o[lo - 1]));
    if (dLow === 0 && !L[lo]) {
      L[lo] = true;
      stepNew.push(lo);
    }
    if (hi < NUM_BLOCKS - 1) {
      const dHigh = mod6(o[hi + 1] - o[hi]);
      if (dHigh === 0 && !L[hi + 1]) {
        L[hi + 1] = true;
        stepNew.push(hi + 1);
      }
    }
    [lo, hi] = groupBounds(L, index);
    anchored = isAnchoredBounds(L, lo);
    // Una fusione è un collegamento creato con un gruppo non ancorato:
    // il gruppo mobile si allarga e continua a ruotare.
    if (!anchored) merges += stepNew.length;
    newLinks.push(...stepNew);
    trace.push({ step: s, moved, orientations: [...o], newLinks: stepNew, anchored });
    if (anchored) break;
    // Variante sperimentale: la rotazione termina al primo nuovo collegamento.
    if (stopOnFirstLock && stepNew.length > 0) break;
  }
  return {
    steps: trace,
    orientations: o,
    locked: L,
    newLinks,
    merges,
    anchoredDuringMove: anchored,
    effectiveSteps: s,
  };
}

export function allLocked(locked: readonly boolean[]): boolean {
  return locked.every(Boolean);
}
