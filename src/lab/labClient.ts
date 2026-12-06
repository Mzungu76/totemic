/** Collegamento al worker del laboratorio. */
import type { LabMove, LabRules, LabState } from './engine';
import type { LabRequest, LabResponse, MoveEval } from './lab.worker';
import type { Measure } from './stats';
import type { ExactStats } from './solver';

type Pending = { ok: (r: LabResponse) => void; ko: (e: Error) => void; progress?: (phase: string, f: number) => void };
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, Pending>();

type Question = LabRequest extends infer R ? (R extends LabRequest ? Omit<R, 'id'> : never) : never;

function ask(q: Question, progress?: Pending['progress']): Promise<LabResponse> {
  if (!worker) {
    worker = new Worker(new URL('./lab.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<LabResponse>) => {
      const p = pending.get(ev.data.id);
      if (!p) return;
      if (ev.data.type === 'progress') return p.progress?.(ev.data.phase, ev.data.f);
      pending.delete(ev.data.id);
      if (ev.data.type === 'error') p.ko(new Error(ev.data.error));
      else p.ok(ev.data);
    };
  }
  const id = ++seq;
  return new Promise((ok, ko) => {
    pending.set(id, { ok, ko, progress });
    worker!.postMessage({ ...q, id } as LabRequest);
  });
}

export async function labMeasure(rules: LabRules, n: number, games: number, progress?: (phase: string, f: number) => void): Promise<Measure> {
  const r = await ask({ type: 'measure', rules, n, games }, progress);
  if (r.type !== 'measure') throw new Error('Risposta inattesa');
  return r.measure;
}
export async function labBot(rules: LabRules, n: number, state: LabState, level: number): Promise<LabMove> {
  const r = await ask({ type: 'bot', rules, n, state, level, seed: Math.floor(Math.random() * 2 ** 31) });
  if (r.type !== 'bot') throw new Error('Risposta inattesa');
  return r.move;
}
export async function labExact(rules: LabRules, n: number, games?: number): Promise<ExactStats | null> {
  const r = await ask({ type: 'exact', rules, n, ...(games ? { games } : {}) });
  if (r.type !== 'exact') throw new Error('Risposta inattesa');
  return r.stats;
}
export async function labEval(rules: LabRules, n: number, state: LabState): Promise<MoveEval[] | null> {
  const r = await ask({ type: 'eval', rules, n, state });
  if (r.type !== 'eval') throw new Error('Risposta inattesa');
  return r.moves;
}
