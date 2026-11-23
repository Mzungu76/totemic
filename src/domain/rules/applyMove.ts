import { MAX_STEPS_PER_MOVE, MIN_STEPS_PER_MOVE } from '../model/constants';
import { buildState, getStateHash } from '../model/state';
import type { GameState, Move, MoveInput, MoveValidation, StepTrace } from '../model/types';
import { getOrientations, lockedFlags } from './alignment';
import { allLocked, groupBounds, isAnchoredBounds, movingIndices, runRotation, stepsToAlignment } from './kernel';

export interface MoveSimulation {
  validation: MoveValidation;
  /** Sequenza di scatti (vuota se la mossa è rifiutata prima della simulazione). */
  trace: StepTrace[];
  effectiveSteps: number;
  newLocks: number[];
  merges: number;
  finalOrientations: number[];
  finalLocks: boolean[];
  victory: boolean;
  /** Posizioni che ruotano: gruppo selezionato + tutti i blocchi sopra. */
  selectedGroupStackIndices: number[];
  /** Scatti che mancano all'allineamento (massimo consentito per questa mossa). */
  maxSteps: number;
}

/**
 * Simula una mossa senza modificare lo stato. Restituisce la traccia scatto per
 * scatto (usata dal renderer per l'animazione) e l'esito della validazione.
 */
export function simulateMove(state: GameState, input: MoveInput): MoveSimulation {
  const orientations = getOrientations(state);
  const locked = lockedFlags(state);
  const empty = (validation: MoveValidation, group: number[] = [], maxSteps = 0): MoveSimulation => ({
    validation,
    trace: [],
    effectiveSteps: 0,
    newLocks: [],
    merges: 0,
    finalOrientations: orientations,
    finalLocks: locked,
    victory: false,
    selectedGroupStackIndices: group,
    maxSteps,
  });

  if (state.status !== 'playing') {
    return empty({ valid: false, code: 'game-over', message: 'La partita è terminata.' });
  }
  if (!state.startChosen) {
    return empty({ valid: false, code: 'start-not-chosen', message: 'Prima il secondo giocatore deve scegliere chi inizia.' });
  }
  const index = state.blocks.findIndex((b) => b.blockId === input.selectedBlockId);
  if (index < 0) {
    return empty({ valid: false, code: 'unknown-block', message: 'Blocco sconosciuto.' });
  }
  const [lo] = groupBounds(locked, index);
  const moving = movingIndices(locked, index);
  if (isAnchoredBounds(locked, lo)) {
    return empty({ valid: false, code: 'anchored-group', message: 'Questo blocco è collegato al Fuoco Sacro e non può più ruotare.' }, moving);
  }
  const maxSteps = stepsToAlignment(orientations, locked, index);
  if (!Number.isInteger(input.steps) || input.steps < MIN_STEPS_PER_MOVE || input.steps > MAX_STEPS_PER_MOVE) {
    return empty({ valid: false, code: 'invalid-steps', message: `Gli scatti devono essere tra ${MIN_STEPS_PER_MOVE} e ${maxSteps}.` }, moving, maxSteps);
  }
  if (input.steps > maxSteps) {
    return empty(
      {
        valid: false,
        code: 'beyond-alignment',
        message: `Il blocco si allinea dopo ${maxSteps} ${maxSteps === 1 ? 'scatto' : 'scatti'}: non si può ruotare oltre l'allineamento.`,
      },
      moving,
      maxSteps,
    );
  }

  const r = runRotation(orientations, locked, index, input.steps);
  return {
    validation: { valid: true },
    trace: r.steps.map((s) => ({
      step: s.step,
      movedStackIndices: s.moved,
      orientationsAfter: s.orientations,
      newLinks: s.newLinks,
      anchored: s.anchored,
    })),
    effectiveSteps: r.effectiveSteps,
    newLocks: r.newLinks,
    merges: r.merges,
    finalOrientations: r.orientations,
    finalLocks: r.locked,
    victory: allLocked(r.locked),
    selectedGroupStackIndices: moving,
    maxSteps,
  };
}

export function validateMove(state: GameState, input: MoveInput): MoveValidation {
  return simulateMove(state, input).validation;
}

/**
 * Applica una mossa valida e restituisce un NUOVO stato immutabile.
 * Lancia un errore se la mossa non è valida: la UI non può forzare mosse illegali.
 */
export function applyMove(state: GameState, input: MoveInput): GameState {
  const sim = simulateMove(state, input);
  if (!sim.validation.valid) throw new Error(sim.validation.message);

  const player = state.players[state.currentPlayerIndex];
  const victory = sim.victory;
  const movesPlayed = state.moveHistory.length + 1;
  const draw = !victory && movesPlayed >= state.rulesConfig.maxMovesSafety;
  const nextIndex = victory || draw ? state.currentPlayerIndex : (state.currentPlayerIndex + 1) % state.players.length;
  const stackOrder = state.blocks.map((b) => b.blockId);
  const common = {
    seed: state.seed,
    blockDefs: state.blockDefs,
    stackOrder,
    orientations: sim.finalOrientations,
    locks: sim.finalLocks,
    players: state.players,
    currentPlayerIndex: nextIndex,
    firstPlayerIndex: state.firstPlayerIndex,
    startChosen: true,
    chooserIndex: state.chooserIndex,
    rulesConfig: state.rulesConfig,
    status: (victory ? 'won' : draw ? 'draw' : 'playing') as GameState['status'],
    winnerId: victory ? player.id : null,
  };
  const hash = getStateHash(buildState(common));
  const move: Move = {
    selectedBlockId: input.selectedBlockId,
    selectedGroupBlockIds: sim.selectedGroupStackIndices.map((i) => stackOrder[i]),
    steps: input.steps,
    effectiveSteps: sim.effectiveSteps,
    resultingLocks: sim.finalLocks.flatMap((l, i) => (l ? [i] : [])),
    newLocks: sim.newLocks,
    merges: sim.merges,
    stateHash: hash,
    victory,
  };
  return buildState({
    ...common,
    moveHistory: [...state.moveHistory, { playerId: player.id, move }],
    repeatedStateKeys: { ...state.repeatedStateKeys, [hash]: (state.repeatedStateKeys[hash] ?? 0) + 1 },
  });
}
