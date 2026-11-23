import { MAX_STEPS_PER_MOVE } from '../model/constants';
import type { RulesConfig } from '../model/types';

/**
 * Configurazione regole MVP.
 *
 * ASSUNZIONE DI DESIGN DICHIARATA — `mustCreateLockPerMove = true`:
 * una mossa è valida solo se crea almeno un nuovo collegamento permanente.
 * Poiché i collegamenti sono sei e non si rompono mai, una partita dura al
 * massimo sei mosse. La variante `false` esiste solo per il simulatore di
 * design (vedi docs/game-balance-report.md), che misura i cicli che produce.
 */
export const DEFAULT_RULES: RulesConfig = Object.freeze({
  mustCreateLockPerMove: true,
  maxStepsPerMove: MAX_STEPS_PER_MOVE,
  stopOnFirstLock: false,
  maxMovesSafety: 200,
});

export function makeRulesConfig(overrides: Partial<RulesConfig> = {}): RulesConfig {
  const cfg = { ...DEFAULT_RULES, ...overrides };
  if (!Number.isInteger(cfg.maxStepsPerMove) || cfg.maxStepsPerMove < 1) {
    throw new Error('maxStepsPerMove deve essere un intero ≥ 1');
  }
  return Object.freeze(cfg);
}
