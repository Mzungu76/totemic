/**
 * Collegamento ai worker del laboratorio: uno per i calcoli lunghi (misure, generatore, tavole esatte, analisi) e uno solo per i bot della
 * partita di prova, così il bot risponde subito anche mentre si misura.
 */
import type { LabMove, LabRules, LabState } from './engine';
import type { LabRequest, LabResponse, MoveEval } from './lab.worker';
import type { Measure } from './stats';
import type { ExactStats } from './solver';

type Pending = { ok: (r: LabResponse) => void; ko: (e: Error) => void; progress?: (phase: string, f: number) => void };
type Which = 'main' | 'play';
const workers: Partial<Record<Which, Worker>> = {};
let seq = 0;
const pending = new Map<number, Pending>();

type Question = LabRequest extends infer R ? (R extends LabRequest ? Omit<R, 'id'> : never) : never;

function ask(q: Question, progress?: Pending['progress'], which: Which = 'main'): Promise<LabResponse> {
  let worker = workers[which];
  if (!worker) {
    worker = workers[which] = new Worker(new URL('./lab.worker.ts', import.meta.url), { type: 'module' });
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
    worker.postMessage({ ...q, id } as LabRequest);
  });
}

export async function labMeasure(rules: LabRules, n: number, games: number, progress?: (phase: string, f: number) => void): Promise<Measure> {
  const r = await ask({ type: 'measure', rules, n, games }, progress);
  if (r.type !== 'measure') throw new Error('Risposta inattesa');
  return r.measure;
}
/** Tavole esatte già chieste (per regole e altezza): in preparazione, pronte o troppo grandi. */
export type TableState = 'pending' | 'ready' | 'none';
const tables = new Map<string, TableState>();
const tableKey = (rules: LabRules, n: number) => `${n}:${JSON.stringify(rules)}`;
export const tableState = (rules: LabRules, n: number): TableState | undefined => tables.get(tableKey(rules, n));
/** Prepara la tavola esatta nel worker dei calcoli (una volta sola per regole e altezza). */
export async function labTable(rules: LabRules, n: number): Promise<TableState> {
  const k = tableKey(rules, n);
  if (tables.has(k) && tables.get(k) !== 'pending') return tables.get(k)!;
  tables.set(k, 'pending');
  const r = await ask({ type: 'table', rules, n });
  const st: TableState = r.type === 'table' && r.ready ? 'ready' : 'none';
  tables.set(k, st);
  return st;
}

/** Mossa del bot (livelli dell'app, 0–4). Il Maestro con la tavola pronta chiede al worker dei calcoli, che la tiene in memoria. */
export async function labBot(rules: LabRules, n: number, state: LabState, level: number): Promise<LabMove> {
  const which: Which = level >= 4 && tableState(rules, n) === 'ready' ? 'main' : 'play';
  const r = await ask({ type: 'bot', rules, n, state, level, seed: Math.floor(Math.random() * 2 ** 31) }, undefined, which);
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
