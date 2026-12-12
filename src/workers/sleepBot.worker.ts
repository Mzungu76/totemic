/// <reference lib="webworker" />
/**
 * Web Worker del bot di Makoka con il Sonno: la ricerca (soprattutto il Maestro, con il solutore esatto) non blocca l'interfaccia.
 * La memoria del solutore resta nel worker per tutta la partita, quindi dopo la prima mossa le risposte sono quasi istantanee.
 */
import type { IMove, IState } from '../domain/interlock/model';
import { botSleepMove } from '../domain/interlock/sleep';
import { voloBotMove } from '../domain/interlock/voloBot';
import { ensureSenzaData } from '../domain/interlock/senzaTables';
import { createRng } from '../domain/model/rng';

export interface SleepBotRequest {
  id: number;
  state: IState;
  level: number;
  seed: number;
  /** Tempo che resta al bot sull'orologio (ms; 0 = senza orologio). */
  clockMs?: number;
}
export type SleepBotResponse = { id: number; move: IMove } | { id: number; error: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
ctx.onmessage = async (ev: MessageEvent<SleepBotRequest>) => {
  const { id, state, level, seed, clockMs = 0 } = ev.data;
  try {
    // partite senza Magie: le tabelle esatte (si scaricano la prima volta, poi restano nel worker)
    await ensureSenzaData(state);
    const rng = createRng(seed >>> 0);
    ctx.postMessage({ id, move: state.sleep?.volo && state.sleep.rounds ? voloBotMove(state, level, () => rng.next(), clockMs) : botSleepMove(state, level, () => rng.next()) } satisfies SleepBotResponse);
  } catch (e) {
    ctx.postMessage({ id, error: e instanceof Error ? e.message : String(e) } satisfies SleepBotResponse);
  }
};
