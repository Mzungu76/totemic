import { MIN_STEPS_PER_MOVE } from '../model/constants';
import { buildState, getStateHash } from '../model/state';
import type { GameState, Move, MoveInput, MoveValidation, StepTrace } from '../model/types';
import { getOrientations, lockedFlags } from './alignment';
import { allLocked, groupBounds, isAnchoredBounds, runRotation } from './kernel';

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
  selectedGroupStackIndices: number[];
}

/**
 * Simula una mossa senza modificare lo stato. Restituisce la traccia scatto per
 * scatto (usata dal renderer per l'animazione) e l'esito della validazione.
 */
export function simulateMove(state: GameState, input: MoveInput): MoveSimulation {
  const orientations = getOrientations(state);
  const locked = lockedFlags(state);
  const empty = (validation: MoveValidation, group: number[] = []): MoveSimulation => ({
    validation,
    trace: [],
    effectiveSteps: 0,
    newLocks: [],
    merges: 0,
    finalOrientations: orientations,
    finalLocks: locked,
    victory: false,
    selectedGroupStackIndices: group,
  });

  if (state.status !== 'playing') {
    return empty({ valid: false, code: 'game-over', message: 'La partita è terminata.' });
  }
  const index = state.blocks.findIndex((b) => b.blockId === input.selectedBlockId);
  if (index < 0) {
    return empty({ valid: false, code: 'unknown-block', message: 'Blocco sconosciuto.' });
  }
  const [lo, hi] = groupBounds(locked, index);
  const group = range(lo, hi);
  const max = state.rulesConfig.maxStepsPerMove;
  if (!Number.isInteger(input.steps) || input.steps < MIN_STEPS_PER_MOVE || input.steps > max) {
    return empty(
      { valid: false, code: 'invalid-steps', message: `Gli scatti devono essere tra ${MIN_STEPS_PER_MOVE} e ${max}.` },
      group,
    );
  }
  if (isAnchoredBounds(locked, lo)) {
    return empty(
      {
        valid: false,
        code: 'anchored-group',
        message: 'Questo gruppo è collegato al Fuoco Sacro e non può più ruotare.',
      },
      group,
    );
  }

  const r = runRotation(orientations, locked, index, input.steps, state.rulesConfig.stopOnFirstLock);
  const trace: StepTrace[] = r.steps.map((s) => ({
    step: s.step,
    movedStackIndices: s.moved,
    orientationsAfter: s.orientations,
    newLinks: s.newLinks,
    anchored: s.anchored,
  }));
  const base = {
    trace,
    effectiveSteps: r.effectiveSteps,
    newLocks: r.newLinks,
    merges: r.merges,
    finalOrientations: r.orientations,
    finalLocks: r.locked,
    victory: allLocked(r.locked),
    selectedGroupStackIndices: group,
  };

  if (state.rulesConfig.mustCreateLockPerMove && r.newLinks.length === 0) {
    return {
      ...base,
      validation: {
        valid: false,
        code: 'no-new-lock',
        message: 'Con questo numero di scatti non si crea nessun nuovo collegamento: la mossa non è valida.',
      },
    };
  }
  if (r.newLinks.length === 0 && r.orientations.every((o, i) => o === orientations[i])) {
    return {
      ...base,
      validation: { valid: false, code: 'no-op', message: 'Un giro completo non cambia il Totem.' },
    };
  }
  return { ...base, validation: { valid: true } };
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
  const provisional = buildState({
    seed: state.seed,
    blockDefs: state.blockDefs,
    stackOrder,
    orientations: sim.finalOrientations,
    locks: sim.finalLocks,
    players: state.players,
    currentPlayerIndex: nextIndex,
    firstPlayerIndex: state.firstPlayerIndex,
    rulesConfig: state.rulesConfig,
    status: victory ? 'won' : draw ? 'draw' : 'playing',
    winnerId: victory ? player.id : null,
  });
  const hash = getStateHash(provisional);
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
    seed: state.seed,
    blockDefs: state.blockDefs,
    stackOrder,
    orientations: sim.finalOrientations,
    locks: sim.finalLocks,
    players: state.players,
    currentPlayerIndex: nextIndex,
    firstPlayerIndex: state.firstPlayerIndex,
    rulesConfig: state.rulesConfig,
    status: provisional.status,
    winnerId: provisional.winnerId,
    moveHistory: [...state.moveHistory, { playerId: player.id, move }],
    repeatedStateKeys: { ...state.repeatedStateKeys, [hash]: (state.repeatedStateKeys[hash] ?? 0) + 1 },
  });
}

function range(a: number, b: number): number[] {
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}
