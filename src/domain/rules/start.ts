import { buildState, getStateHash } from '../model/state';
import type { GameState } from '../model/types';
import { getOrientations, lockedFlags } from './alignment';

/**
 * Il secondo giocatore sceglie chi inizia (può scegliere sé stesso).
 * Ammesso una sola volta, prima della prima mossa. Restituisce un nuovo stato.
 */
export function chooseFirstPlayer(state: GameState, playerIndex: number): GameState {
  if (state.status !== 'playing') throw new Error('La partita è terminata.');
  if (state.startChosen) throw new Error('Chi inizia è già stato scelto.');
  if (!Number.isInteger(playerIndex) || playerIndex < 0 || playerIndex >= state.players.length) {
    throw new Error('Giocatore non valido.');
  }
  const common = {
    seed: state.seed,
    blockDefs: state.blockDefs,
    stackOrder: state.blocks.map((b) => b.blockId),
    orientations: getOrientations(state),
    locks: lockedFlags(state),
    players: state.players,
    currentPlayerIndex: playerIndex,
    firstPlayerIndex: playerIndex,
    startChosen: true,
    chooserIndex: state.chooserIndex,
    rulesConfig: state.rulesConfig,
  };
  return buildState({ ...common, repeatedStateKeys: { [getStateHash(buildState(common))]: 1 } });
}
