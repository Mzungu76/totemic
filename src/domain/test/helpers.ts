import type { Player, RulesConfig } from '../model/types';
import { createGameFromOrientations } from '../model/state';

export const P1: Player = { id: 'p1', name: 'Anna', type: 'human', avatarKey: 'fox', color: '#E8573F' };
export const P2: Player = { id: 'p2', name: 'Bruno', type: 'human', avatarKey: 'bear', color: '#2F8F9D' };
export const P3: Player = { id: 'p3', name: 'Carla', type: 'human', avatarKey: 'owl', color: '#F6C445' };
export const TWO = [P1, P2];

/** Stack predefinito dal basso: eagle, wolf, bear, owl, bison, puma. */
export function game(orientations: number[], rules?: RulesConfig, players: Player[] = TWO) {
  return createGameFromOrientations({ orientations, players, rulesConfig: rules });
}

export function orients(state: { blocks: readonly { orientation: number }[] }): number[] {
  return state.blocks.map((b) => b.orientation);
}

export function lockIdx(state: { locks: readonly { locked: boolean; linkIndex: number }[] }): number[] {
  return state.locks.filter((l) => l.locked).map((l) => l.linkIndex);
}
