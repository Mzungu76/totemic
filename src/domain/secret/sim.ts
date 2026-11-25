import { applyAction, createSecretGame, headOf, publicAction, viewOf, type SAction, type SState, type SecretRules } from './model';
import { DEFAULT_SECRET_RULES } from './model';
import { makeSecretBot, type BotParams, type BetParams, DEFAULT_BOT, DEFAULT_BET } from './bots';

export interface SecretResult {
  state: SState;
  winner: number;
  /** Turno in cui è stato piazzato il segnalino (−1 se non successo). */
  closeTurn: number;
  turns: number;
  /** Il segnalino è scattato per fine round. */
  timeUp: boolean;
  /** Round completati nella fase libera. */
  freeRounds: number;
  /** Azioni del finale Nim. */
  finalActions: number;
  accusations: { correct: number; wrong: number };
  ownerPos: number[];
}

/** Gioca una partita: levels[p] = livello del bot al posto p. */
export function playSecret(levels: number[], seed: number, rules: SecretRules = DEFAULT_SECRET_RULES, params: BotParams = DEFAULT_BOT, betParams: BetParams = DEFAULT_BET): SecretResult {
  let s = createSecretGame(levels.length, seed, rules);
  const bots = levels.map((l, p) => makeSecretBot(l, p, seed, params, betParams));
  const ownerPos = levels.map((_, p) => s.order.indexOf(headOf(s, p)));
  let guard = 0;
  while (!s.over) {
    if (guard++ > 5000) throw new Error('Partita senza fine');
    const actor = s.current;
    const a: SAction = bots[actor].act(viewOf(s, actor));
    const pre = s;
    s = applyAction(s, a);
    bots.forEach((b, p) => {
      if (p !== actor) b.observe(viewOf(pre, p), actor, publicAction(a));
    });
  }
  const acc = { correct: 0, wrong: 0 };
  let closeTurn = -1;
  for (const e of s.log) {
    if (e.accusation) acc[e.accusation.correct ? 'correct' : 'wrong']++;
    if (e.action.kind === 'close' && e.player >= 0) closeTurn = e.turn;
  }
  const finalStart = s.log.findIndex((e) => e.action.kind === 'close');
  const finalActions = finalStart < 0 ? 0 : s.log.length - finalStart - 1;
  return { state: s, winner: s.winner, closeTurn, turns: s.turn, timeUp: s.timeUp, freeRounds: s.round, finalActions, accusations: acc, ownerPos };
}
