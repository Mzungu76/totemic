/**
 * Bot con un giudizio delle posizioni (prova dell'08/12/2026): ricerca alfa-beta a tempo che, dove non vede la fine, stima la posizione
 * con un giudizio imparato dal gioco perfetto (regressione logistica su caratteristiche che non dipendono dal numero di teste).
 */
import { isAligned, labApply, labMoves, movableGroups, wallsOf, type LabMove, type LabRules, type LabState } from './engine';
import { codeOf, layoutOf } from './solver';

const isMagic = (m: LabMove) => m.k === 'sleep' || m.k === 'rage';
const bits = (x: number) => {
  let c = 0;
  for (; x; x &= x - 1) c++;
  return c;
};

/** Caratteristiche della posizione per chi muove (la prima è la costante). */
export function evalFeatures(r: LabRules, s: LabState): number[] {
  const n = s.o.length;
  const ms = labMoves(r, s);
  let wins = 0, safe = 0, flights = 0, magic = 0;
  for (const m of ms) {
    const t = labApply(r, s, m);
    if (t.winner === s.cur) {
      wins++;
      continue;
    }
    if (m.k === 'shift') flights++;
    if (isMagic(m)) magic++;
    if (t.winner === -1 && t.cur !== s.cur && labMoves(r, t).some((x) => labApply(r, t, x).winner === t.cur)) continue;
    safe++;
  }
  const nonZero = s.o.filter((v) => v !== 0).length;
  let links = s.o[0] === 0 ? 1 : 0;
  for (let i = 1; i < n; i++) if (s.o[i] === s.o[i - 1]) links++;
  const groups = movableGroups(s.o, wallsOf(s)).length;
  const dist = s.o.reduce((a, v) => a + ((6 - v) % 6), 0);
  const me = s.cur, op = me === 0 ? 1 : 0;
  const tm = s.tok?.[me] ?? 0, to = s.tok?.[op] ?? 0;
  const aligned = s.o.filter((_, i) => isAligned(s.o, i)).length;
  return [
    1, wins > 0 ? 1 : 0, safe / Math.max(1, ms.length), safe === 0 ? 1 : 0, safe === 1 ? 1 : 0, Math.min(safe, 12) / 12, ms.length / 20,
    nonZero / n, links / n, groups / n, aligned / n, dist / (5 * n), nonZero % 2, dist % 2, groups % 2, tm / 3, to / 3, (tm - to) / 3,
    (s.sleeper ?? -1) >= 0 ? 1 : 0, (s.aa ?? 0) ? 1 : 0, flights / 4, magic / 8, bits(s.fx ?? 0) / n, s.o[0] === 0 ? 1 : 0,
  ];
}

export type EvalModel = { w: number[]; hidden?: { W: number[][]; v: number[] } };
const sigm = (z: number) => 1 / (1 + Math.exp(-z));
/** Probabilità che chi muove vinca. */
export function evalProb(model: EvalModel, x: number[]): number {
  if (model.hidden) {
    const h = model.hidden.W.map((row) => Math.max(0, row.reduce((a, v, i) => a + v * x[i], 0)));
    return sigm(model.hidden.v.reduce((a, v, i) => a + v * (i === 0 ? 1 : h[i - 1]), 0));
  }
  return sigm(model.w.reduce((a, v, i) => a + v * x[i], 0));
}

type Lim = { until: number; nodes: number };
const TIMEOUT = new Error('tempo scaduto');
const WIN = 1000;

/** Ricerca alfa-beta a tempo con il giudizio alle foglie; tra mosse di pari valore sceglie a caso. */
export function evalSearchMove(r: LabRules, s: LabState, budgetMs: number, rand: () => number, model: EvalModel | ((t: LabState) => number)): LabMove {
  const ms = labMoves(r, s);
  if (ms.length <= 1) return ms[0];
  const lay = layoutOf(r, s.o.length);
  const lim: Lim = { until: performance.now() + budgetMs, nodes: 0 };
  const leafMemo = new Map<number, number>();
  const leaf = (t: LabState): number => {
    const c = codeOf(t, lay);
    let v = leafMemo.get(c);
    if (v === undefined) {
      v = typeof model === 'function' ? model(t) : 2 * evalProb(model, evalFeatures(r, t)) - 1;
      leafMemo.set(c, v);
    }
    return v;
  };
  const tt = new Map<string, number>();
  const nm = (t: LabState, depth: number, alpha: number, beta: number, ply: number): number => {
    if (t.winner !== -1) return t.winner === t.cur ? WIN - ply : -(WIN - ply);
    if (t.draw) return 0;
    if (depth === 0) return leaf(t);
    if ((++lim.nodes & 127) === 0 && performance.now() > lim.until) throw TIMEOUT;
    const key = `${codeOf(t, lay)}:${depth}`;
    const hit = tt.get(key);
    if (hit !== undefined) return hit;
    const alpha0 = alpha;
    let best = -Infinity;
    for (const m of labMoves(r, t)) {
      const u = labApply(r, t, m);
      const v = u.winner !== -1 ? (u.winner === t.cur ? WIN - ply - 1 : -(WIN - ply - 1)) : u.cur === t.cur ? nm(u, depth - 1, alpha, beta, ply + 1) : -nm(u, depth - 1, -beta, -alpha, ply + 1);
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    // solo i valori esatti (né tagli in alto né in basso)
    if (best > alpha0 && best < beta) tt.set(key, best);
    return best;
  };
  let order = ms.map((m) => ({ m, v: 0 }));
  let chosen = order;
  for (let depth = 1; depth <= 40; depth++) {
    const scored: { m: LabMove; v: number }[] = [];
    try {
      for (const { m } of order) {
        const u = labApply(r, s, m);
        const v = u.winner !== -1 ? (u.winner === s.cur ? WIN : -WIN) : u.cur === s.cur ? nm(u, depth - 1, -Infinity, Infinity, 1) : -nm(u, depth - 1, -Infinity, Infinity, 1);
        scored.push({ m, v });
      }
    } catch (e) {
      if (e === TIMEOUT) break;
      throw e;
    }
    scored.sort((a, b) => b.v - a.v);
    order = scored;
    chosen = scored;
    if (Math.abs(scored[0].v) > WIN - 100) break;
    if (performance.now() > lim.until) break;
  }
  const top = chosen[0].v;
  const best = chosen.filter((x) => x.v >= top - 1e-9);
  return best[Math.floor(rand() * best.length)].m;
}

/**
 * Ricerca ad albero Monte Carlo (UCT) con il risolutore delle foglie vinte/perse: da ogni posizione gioca partite veloci di prova (prende
 * la vittoria immediata, altrimenti una mossa a caso) e tiene le mosse che vincono più spesso.
 */
type MNode = { s: LabState; moves: LabMove[]; kids: (MNode | null)[]; n: number; w: number; proven: number };
export function mctsMove(r: LabRules, s: LabState, budgetMs: number, rand: () => number, c = 1.2): LabMove {
  const root = mk(r, s);
  if (root.moves.length <= 1) return root.moves[0];
  const until = performance.now() + budgetMs;
  let it = 0;
  while ((it++ & 15) !== 0 || performance.now() < until) {
    iterate(r, root, rand, c);
    if (root.proven !== 0) break;
  }
  // mossa: vittoria dimostrata, altrimenti la più visitata (mai una sconfitta dimostrata se c'è altro)
  let best = -1, bestScore = -Infinity;
  root.kids.forEach((k, i) => {
    if (!k) return;
    const sign = k.s.cur === s.cur ? 1 : -1;
    const proven = k.s.winner !== -1 ? (k.s.winner === s.cur ? 1 : -1) : sign * k.proven;
    const score = proven === 1 ? 1e12 : proven === -1 ? -1e12 + k.n : k.n;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return root.moves[best];
}
function mk(r: LabRules, s: LabState): MNode {
  const moves = s.winner !== -1 || s.draw ? [] : labMoves(r, s);
  return { s, moves, kids: moves.map(() => null), n: 0, w: 0, proven: s.winner !== -1 ? (s.winner === s.cur ? 1 : -1) : 0 };
}
/** Un giro: selezione, espansione, partita di prova, risalita. Restituisce il risultato per chi muove in `node`. */
function iterate(r: LabRules, node: MNode, rand: () => number, c: number): number {
  if (node.s.winner !== -1) return node.s.winner === node.s.cur ? 1 : 0;
  if (node.s.draw || node.moves.length === 0) return 0.5;
  let res: number;
  const empty = node.kids.findIndex((k) => k === null);
  if (empty >= 0) {
    const t = labApply(r, node.s, node.moves[empty]);
    const kid = mk(r, t);
    node.kids[empty] = kid;
    const out = rollout(r, t, rand);
    // `out` = 1 se vince chi muove in t
    const forMe = t.cur === node.s.cur ? out : 1 - out;
    kid.n++;
    kid.w += out;
    res = forMe;
  } else {
    // UCT tra i figli (valore per chi muove qui), saltando le sconfitte dimostrate
    let bi = -1, bv = -Infinity;
    const ln = Math.log(node.n + 1);
    for (let i = 0; i < node.kids.length; i++) {
      const k = node.kids[i]!;
      const same = k.s.cur === node.s.cur;
      const pk = k.s.winner !== -1 ? (k.s.winner === node.s.cur ? 1 : -1) : same ? k.proven : -k.proven;
      if (pk === 1) {
        node.proven = 1;
        bi = i;
        break;
      }
      if (pk === -1) continue;
      const q = same ? k.w / k.n : 1 - k.w / k.n;
      const v = q + c * Math.sqrt(ln / k.n);
      if (v > bv) {
        bv = v;
        bi = i;
      }
    }
    if (bi < 0) {
      node.proven = -1;
      res = 0;
    } else {
      const k = node.kids[bi]!;
      const out = iterate(r, k, rand, c);
      k.n++;
      k.w += out;
      res = k.s.cur === node.s.cur ? out : 1 - out;
    }
  }
  node.n++;
  return res;
}
/** Partita di prova veloce: 1 se vince chi muove in `s`, 0 se perde, ½ se finisce patta o troppo lunga. */
function rollout(r: LabRules, s0: LabState, rand: () => number): number {
  let s = s0;
  for (let p = 0; p < 80; p++) {
    if (s.winner !== -1) return s.winner === s0.cur ? 1 : 0;
    if (s.draw) return 0.5;
    const ms = labMoves(r, s);
    let next: LabState | null = null;
    for (const m of ms) {
      const t = labApply(r, s, m);
      if (t.winner === s.cur) {
        next = t;
        break;
      }
    }
    s = next ?? labApply(r, s, ms[Math.floor(rand() * ms.length)]);
  }
  return 0.5;
}
