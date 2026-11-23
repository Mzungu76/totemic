/**
 * Client dei bot: usa un Web Worker quando disponibile, altrimenti calcola sul
 * thread principale (con una pausa per lasciare aggiornare la UI).
 */
import { chooseBotMove, serializeGame, type BotDecision, type BotLevel, type GameState } from '../domain';
import type { BotRequest, BotResponse, TournamentConfig, TournamentResult } from '../workers/protocol';

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (r: BotResponse) => void; onProgress?: (done: number, total: number) => void }>();

function getWorker(): Worker | null {
  if (worker) return worker;
  if (typeof Worker === 'undefined') return null;
  try {
    worker = new Worker(new URL('../workers/bot.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<BotResponse>) => {
      const r = ev.data;
      const p = pending.get(r.id);
      if (!p) return;
      if (r.kind === 'tournament-progress') {
        p.onProgress?.(r.done, r.total);
        return;
      }
      pending.delete(r.id);
      p.resolve(r);
    };
    worker.onerror = () => {
      // Se il worker fallisce, si torna al calcolo sul thread principale.
      worker?.terminate();
      worker = null;
      for (const [id, p] of pending) p.resolve({ id, kind: 'error', message: 'worker-failed' });
      pending.clear();
    };
    return worker;
  } catch {
    return null;
  }
}

function send(req: BotRequest, onProgress?: (done: number, total: number) => void): Promise<BotResponse> {
  const w = getWorker();
  if (!w) return Promise.resolve({ id: req.id, kind: 'error', message: 'no-worker' });
  return new Promise((resolve) => {
    pending.set(req.id, { resolve, onProgress });
    w.postMessage(req);
  });
}

export async function requestBotMove(state: GameState, level: BotLevel): Promise<BotDecision> {
  const id = ++seq;
  const res = await send({ id, kind: 'move', game: serializeGame(state), level, options: { timeBudgetMs: 1200 } });
  if (res.kind === 'move') return res.decision;
  // Ripiego sul thread principale.
  await new Promise((r) => setTimeout(r, 0));
  return chooseBotMove(state, level, { timeBudgetMs: 800 });
}

export async function runTournamentInWorker(
  config: TournamentConfig,
  onProgress?: (done: number, total: number) => void,
): Promise<TournamentResult> {
  const id = ++seq;
  const res = await send({ id, kind: 'tournament', config }, onProgress);
  if (res.kind === 'tournament') return res.result;
  const { runTournament } = await import('../workers/tournament');
  return runTournament(config, (d) => onProgress?.(d, config.games));
}
