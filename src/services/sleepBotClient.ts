/**
 * Mossa del bot con il Sonno, calcolata in un Web Worker (senza bloccare l'interfaccia). Dove i worker non ci sono (o falliscono) si
 * calcola sul thread principale dopo una pausa, come prima.
 */
import type { IMove, IState } from '../domain/interlock/model';
import { botSleepMove, sleepMoves } from '../domain/interlock/sleep';
import { createRng } from '../domain/model/rng';
import type { SleepBotRequest, SleepBotResponse } from '../workers/sleepBot.worker';

let worker: Worker | null = null;
let broken = false;
let seq = 0;
const pending = new Map<number, { resolve: (m: IMove) => void; reject: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (broken || typeof Worker === 'undefined') return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('../workers/sleepBot.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<SleepBotResponse>) => {
      const r = ev.data;
      const p = pending.get(r.id);
      if (!p) return;
      pending.delete(r.id);
      if ('move' in r) p.resolve(r.move);
      else p.reject(new Error(r.error));
    };
    worker.onerror = () => {
      broken = true;
      worker?.terminate();
      worker = null;
      for (const p of pending.values()) p.reject(new Error('worker-failed'));
      pending.clear();
    };
    return worker;
  } catch {
    broken = true;
    return null;
  }
}

/** La mossa del bot (livello 0–3) da questo stato; `seed` rende la scelta ripetibile; `clockMs` = tempo che resta al bot (0 = senza orologio). */
export function requestSleepBotMove(state: IState, level: number, seed: number, clockMs = 0): Promise<IMove> {
  // senza worker: il bot del Volo (con le tabelle dell'apertura) si carica solo se serve
  const local = async (): Promise<IMove> => {
    const rng = createRng(seed >>> 0);
    if (state.sleep?.volo && state.sleep.rounds) {
      const { voloBotMove } = await import('../domain/interlock/voloBot');
      await (await import('../domain/interlock/senzaTables')).ensureSenzaData(state);
      return voloBotMove(state, level, () => rng.next(), clockMs);
    }
    return new Promise<IMove>((resolve) => setTimeout(() => resolve(botSleepMove(state, level, () => rng.next())), 0));
  };
  const w = getWorker();
  if (!w) return local().then((m) => legalOr(state, m, seed));
  const id = ++seq;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const answer = new Promise<IMove>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    w.postMessage({ id, state, level, seed, clockMs } satisfies SleepBotRequest);
  }).catch(() => local());
  // rete di sicurezza (12/12/2026): se il worker non risponde in tempo si ferma e si rifà, e il bot gioca comunque una mossa legale
  const late = new Promise<IMove>((resolve) => {
    timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      worker?.terminate();
      worker = null;
      for (const p of pending.values()) p.reject(new Error('worker-restarted'));
      pending.clear();
      resolve(fallbackMove(state, seed));
    }, botTimeoutMs(level));
  });
  return Promise.race([answer, late])
    .then((m) => legalOr(state, m, seed))
    .finally(() => clearTimeout(timer));
}

/** Tempo massimo di una risposta del bot (ms): le ricerche hanno già un tetto di tempo, questo scatta solo se qualcosa si blocca. */
export const botTimeoutMs = (level: number): number => (level >= 3 ? 45_000 : 20_000);

/** Una mossa legale qualsiasi (rotazioni prima): la scelta d'emergenza quando il bot non risponde o risponde con una mossa non legale. */
function fallbackMove(state: IState, seed: number): IMove {
  const all = sleepMoves(state);
  const rots = all.filter((m) => m.steps > 0);
  const pool = rots.length ? rots : all;
  return pool[(seed >>> 0) % pool.length];
}

/** La mossa del bot se è legale; altrimenti (non dovrebbe succedere: la partita si bloccherebbe) una mossa legale, con un avviso in console. */
export function legalOr(state: IState, m: IMove, seed: number): IMove {
  const ok = !!m && sleepMoves(state).some((x) => x.pos === m.pos && x.steps === m.steps && x.to === m.to);
  if (ok) return m;
  console.error('bot: mossa non legale, ne gioco un\'altra', JSON.stringify(m), JSON.stringify(state.o), JSON.stringify(state.sleep?.open));
  return fallbackMove(state, seed);
}
