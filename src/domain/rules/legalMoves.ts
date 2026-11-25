import type { GameState, MoveInput } from '../model/types';
import { getOrientations, lockedFlags } from './alignment';
import { getMovableGroups } from './groups';
import { movingIndices, runRotation, stepsToAlignment } from './kernel';

export interface LegalMove extends MoveInput {
  /** Posizioni che ruotano (gruppo + blocchi sopra). */
  groupStackIndices: number[];
  effectiveSteps: number;
  newLocks: number[];
  /** Orientamenti risultanti. */
  resultKey: string;
  victory: boolean;
}

/**
 * Tutte le mosse legali: per ogni gruppo non ancorato, da 1 scatto fino
 * all'allineamento. Il gruppo è identificato dal suo blocco più basso; toccare
 * qualunque blocco del gruppo seleziona comunque lo stesso gruppo.
 * Mosse diverse portano sempre a posizioni diverse.
 */
export function getLegalMoves(state: GameState): LegalMove[] {
  if (state.status !== 'playing' || !state.startChosen) return [];
  const orientations = getOrientations(state);
  const locked = lockedFlags(state);
  const moves: LegalMove[] = [];
  for (const g of getMovableGroups(state)) {
    const index = g.stackIndices[0];
    const max = stepsToAlignment(orientations, locked, index);
    const r = runRotation(orientations, locked, index, max);
    for (const s of r.steps) {
      moves.push({
        selectedBlockId: g.blockIds[0],
        steps: s.step,
        groupStackIndices: movingIndices(locked, index),
        effectiveSteps: s.step,
        newLocks: s.newLinks,
        resultKey: s.orientations.join(''),
        victory: s.newLinks.length > 0 && locked.filter((l) => !l).length === 1,
      });
    }
  }
  return moves;
}

/** Compatibilità: le mosse legali sono già tutte distinte. */
export function getDistinctLegalMoves(state: GameState): LegalMove[] {
  return getLegalMoves(state);
}
