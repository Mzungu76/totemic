import { NUM_ORIENTATIONS, STEP_DEGREES } from './constants';

/** Modulo matematico sempre non negativo (−1 mod 6 = 5). */
export function mod6(n: number): number {
  return ((n % NUM_ORIENTATIONS) + NUM_ORIENTATIONS) % NUM_ORIENTATIONS;
}

/** Normalizza un orientamento intero in 0..5. */
export function normalizeOrientation(o: number): number {
  if (!Number.isInteger(o)) throw new Error(`Orientamento non intero: ${o}`);
  return mod6(o);
}

/** Ruota in senso orario di `steps` scatti da 60°. */
export function rotateClockwise(o: number, steps: number): number {
  return mod6(o + steps);
}

export function stepsToDegrees(steps: number): number {
  return steps * STEP_DEGREES;
}

/** Angolo effettivo modulo 360 (es. 7 scatti = 420° ≡ 60°). */
export function stepsToNetDegrees(steps: number): number {
  return mod6(steps) * STEP_DEGREES;
}

export function orientationToDegrees(o: number): number {
  return mod6(o) * STEP_DEGREES;
}
