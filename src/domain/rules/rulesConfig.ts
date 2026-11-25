import type { RulesConfig } from '../model/types';

/**
 * Configurazione del regolamento. Le regole di movimento sono fisse (vedi kernel.ts):
 * qui resta solo il limite di sicurezza, che con questo regolamento non scatta mai.
 */
export const DEFAULT_RULES: RulesConfig = Object.freeze({
  maxMovesSafety: 100,
});

export function makeRulesConfig(overrides: Partial<RulesConfig> = {}): RulesConfig {
  return Object.freeze({ ...DEFAULT_RULES, ...overrides });
}
