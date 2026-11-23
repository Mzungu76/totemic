import type { GameState } from '../model/types';

/** Il Totem è completo quando tutti e sei i collegamenti (base inclusa) sono permanenti. */
export function checkVictory(state: GameState): boolean {
  return state.locks.every((l) => l.locked);
}

export function getWinner(state: GameState): string | null {
  return state.status === 'won' ? state.winnerId : null;
}
