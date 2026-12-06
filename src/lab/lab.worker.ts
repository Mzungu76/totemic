/// <reference lib="webworker" />
/**
 * Worker del laboratorio: misure (analisi esatta e partite tra bot), mosse del bot e analisi delle mosse durante una partita di prova.
 * Le soluzioni esatte restano in memoria (per regole e altezza), così dopo la prima volta le risposte sono immediate.
 */
import { labApply, labBotMove, labMoves, labStart, type LabMove, type LabRules, type LabState } from './engine';
import { exactStats, moveValue, perfectMove, solve, type ExactStats, type Solution } from './solver';
import { eloLadder, measure, mulberry, solKey, type Measure } from './stats';

export type LabRequest =
  | { id: number; type: 'measure'; rules: LabRules; n: number; games: number }
  | { id: number; type: 'bot'; rules: LabRules; n: number; state: LabState; level: number; seed: number }
  | { id: number; type: 'eval'; rules: LabRules; n: number; state: LabState }
  | { id: number; type: 'exact'; rules: LabRules; n: number; games?: number };
export type MoveEval = { move: LabMove; value: number; depth: number };
export type LabResponse =
  | { id: number; type: 'progress'; phase: string; f: number }
  | { id: number; type: 'measure'; measure: Measure }
  | { id: number; type: 'bot'; move: LabMove }
  | { id: number; type: 'eval'; moves: MoveEval[] | null }
  | { id: number; type: 'exact'; stats: ExactStats | null }
  | { id: number; type: 'error'; error: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
const cache = new Map<string, Solution | null>();
const solFor = (rules: LabRules, n: number): Solution | null => {
  const k = solKey(rules, n);
  if (!cache.has(k)) cache.set(k, solve(rules, n, labStart(rules, n, 0)));
  return cache.get(k)!;
};

ctx.onmessage = (ev: MessageEvent<LabRequest>) => {
  const q = ev.data;
  try {
    if (q.type === 'measure') {
      let last = 0;
      const m = measure(q.rules, q.n, q.games, (phase, f) => {
        const now = Date.now();
        if (now - last < 120 && f < 1) return;
        last = now;
        ctx.postMessage({ id: q.id, type: 'progress', phase, f } satisfies LabResponse);
      }, cache);
      ctx.postMessage({ id: q.id, type: 'measure', measure: m } satisfies LabResponse);
    } else if (q.type === 'bot') {
      const rand = mulberry(q.seed);
      const sol = q.level >= 3 ? solFor(q.rules, q.n) : null;
      const apply = (s: LabState, m: LabMove) => labApply(q.rules, s, m);
      const move = sol ? perfectMove(q.rules, sol, q.state, rand, apply) : labBotMove(q.rules, q.state, q.level, rand);
      ctx.postMessage({ id: q.id, type: 'bot', move } satisfies LabResponse);
    } else if (q.type === 'exact') {
      // generatore: solo l'analisi esatta, senza tenere la soluzione in memoria
      let stats: ExactStats | null;
      if (q.games) {
        // anche l'Elo: misura completa con poche partite (il Perfetto usa la tavola esatta)
        const m = measure(q.rules, q.n, q.games);
        stats = m.exact ? { ...m.exact, elo: eloLadder(m), ...(m.levelErr ? { mediumErr: m.levelErr[2].err } : {}) } : null;
      } else {
        const sol = solve(q.rules, q.n, labStart(q.rules, q.n, 0));
        stats = sol ? exactStats(q.rules, sol) : null;
      }
      ctx.postMessage({ id: q.id, type: 'exact', stats } satisfies LabResponse);
    } else {
      const sol = solFor(q.rules, q.n);
      const moves = sol ? labMoves(q.rules, q.state).map((m) => ({ move: m, ...moveValue(sol, q.state, labApply(q.rules, q.state, m)) })) : null;
      ctx.postMessage({ id: q.id, type: 'eval', moves } satisfies LabResponse);
    }
  } catch (e) {
    ctx.postMessage({ id: q.id, type: 'error', error: e instanceof Error ? e.message : String(e) } satisfies LabResponse);
  }
};
