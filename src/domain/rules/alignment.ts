import type { GameState, LockState } from '../model/types';
import { relativeOrientations } from './kernel';

export function getOrientations(state: GameState): number[] {
  return state.blocks.map((b) => b.orientation);
}

/** d[i] per i = 0..5 (vedi kernel.ts). */
export function getRelativeOrientations(state: GameState): number[] {
  return relativeOrientations(getOrientations(state));
}

/** Indici dei collegamenti permanenti. */
export function getLockedLinks(state: GameState): number[] {
  return state.locks.filter((l) => l.locked).map((l) => l.linkIndex);
}

export function lockedFlags(state: GameState): boolean[] {
  return state.locks.map((l) => l.locked);
}

export function buildLocks(blockIdsBottomUp: readonly string[], locked: readonly boolean[]): LockState[] {
  return locked.map((isLocked, i) => ({
    linkIndex: i,
    lowerBlockId: i === 0 ? 'base' : blockIdsBottomUp[i - 1],
    upperBlockId: blockIdsBottomUp[i],
    locked: isLocked,
  }));
}
