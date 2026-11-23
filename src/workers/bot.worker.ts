/// <reference lib="webworker" />
/**
 * Web Worker dei bot: la ricerca (soprattutto livelli 4-5) non blocca la UI.
 * Riceve lo stato serializzato e restituisce solo la decisione: nessun accesso al DOM.
 */
import { chooseBotMove, deserializeGame } from '../domain';
import type { BotRequest, BotResponse } from './protocol';
import { runTournament } from './tournament';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (ev: MessageEvent<BotRequest>) => {
  const req = ev.data;
  try {
    if (req.kind === 'move') {
      const decision = chooseBotMove(deserializeGame(req.game), req.level, req.options);
      ctx.postMessage({ id: req.id, kind: 'move', decision } satisfies BotResponse);
    } else {
      const result = runTournament(req.config, (done) =>
        ctx.postMessage({ id: req.id, kind: 'tournament-progress', done, total: req.config.games } satisfies BotResponse),
      );
      ctx.postMessage({ id: req.id, kind: 'tournament', result } satisfies BotResponse);
    }
  } catch (e) {
    ctx.postMessage({ id: req.id, kind: 'error', message: e instanceof Error ? e.message : String(e) } satisfies BotResponse);
  }
};
