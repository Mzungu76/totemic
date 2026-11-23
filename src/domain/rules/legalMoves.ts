import type { GameState, MoveInput } from '../model/types';
import { getOrientations, lockedFlags } from './alignment';
import { getMovableGroups } from './groups';
import { runRotation } from './kernel';

export interface LegalMove extends MoveInput {
  /** Posizioni del gruppo che si muove. */
  groupStackIndices: number[];
  effectiveSteps: number;
  newLocks: number[];
  /** Orientamenti risultanti (per deduplicare mosse equivalenti). */
  resultKey: string;
  victory: boolean;
}

/**
 * Tutte le mosse legali. Per ogni gruppo non ancorato elenca i numeri di scatti
 * da 1 fino al punto in cui la rotazione si ferma (ancoraggio) o al limite.
 * Scatti oltre l'ancoraggio (o oltre il primo lock nella variante stopOnFirstLock)
 * sono legali ma equivalenti e quindi non elencati.
 *
 * Il gruppo è identificato dal suo blocco più basso (selectedBlockId): toccare
 * qualunque blocco del gruppo seleziona comunque l'intero gruppo.
 */
export function getLegalMoves(state: GameState): LegalMove[] {
  if (state.status !== 'playing') return [];
  const orientations = getOrientations(state);
  const locked = lockedFlags(state);
  const { mustCreateLockPerMove, maxStepsPerMove, stopOnFirstLock } = state.rulesConfig;
  const startKey = orientations.join('');
  const moves: LegalMove[] = [];
  for (const g of getMovableGroups(state)) {
    const index = g.stackIndices[0];
    const r = runRotation(orientations, locked, index, maxStepsPerMove, stopOnFirstLock);
    const created: number[] = [];
    for (const s of r.steps) {
      created.push(...s.newLinks);
      const key = s.orientations.join('');
      const valid = mustCreateLockPerMove ? created.length > 0 : created.length > 0 || key !== startKey;
      if (valid) {
        const lockedAfter = locked.map((l, i) => l || created.includes(i));
        moves.push({
          selectedBlockId: g.blockIds[0],
          steps: s.step,
          groupStackIndices: g.stackIndices,
          effectiveSteps: s.step,
          newLocks: [...created],
          resultKey: key,
          victory: lockedAfter.every(Boolean),
        });
      }
    }
  }
  return moves;
}

/** Mosse legali deduplicate per stato risultante (il minimo numero di scatti per esito). */
export function getDistinctLegalMoves(state: GameState): LegalMove[] {
  const seen = new Set<string>();
  return getLegalMoves(state).filter((m) => {
    const k = m.resultKey;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
