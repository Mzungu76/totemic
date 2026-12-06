/**
 * Analisi esatta di un regolamento del laboratorio: tutte le posizioni raggiungibili dalla partenza, e per ognuna se chi muove vince,
 * perde o se la Luna può durare per sempre (patta, solo con «Sposta»), con quante mosse.
 *
 * Il gioco è imparziale (le mosse non dipendono da chi muove), quindi una posizione è: orientamenti, apertura in corso e, se gli
 * spostamenti sono limitati, quanti ne hanno fatti chi muove e l'altro. Analisi a ritroso (retrograda): dalle posizioni finali si risale;
 * quelle che restano senza valore sono patte (si gira in tondo). Chi vince sceglie la vittoria più rapida, chi perde resiste il più a lungo.
 */
import { mod6 } from '../domain/model/orientation';
import { LAB_LEVELS, labBotMove, labMoves, movableGroups, shiftAllowed, shiftIds, OPEN_MAX, type LabMove, type LabRules, type LabState } from './engine';

export interface Solution {
  n: number;
  lay: Layout;
  /** codice → indice della posizione (−1 = non raggiungibile). */
  index: Int32Array;
  /** valore per chi muove: 1 vince, −1 perde, 0 patta. */
  value: Int8Array;
  /** mosse alla fine con il gioco migliore (vincere presto, perdere tardi). */
  depth: Int32Array;
  codes: Int32Array;
  edges: number;
}

export interface ExactStats {
  /** posizioni raggiungibili (e quante dopo l'apertura). */
  states: number;
  playStates: number;
  /** mosse possibili in media per posizione (tutte / dopo l'apertura). */
  branching: number;
  branchingPlay: number;
  /** chi vince dalla partenza con il gioco perfetto. */
  startValue: 'first' | 'second' | 'draw';
  /** durata della Luna (mosse) con il gioco perfetto (vuoto se patta). */
  perfectLength: number | null;
  /** mosse vincenti alla prima mossa / mosse possibili. */
  firstWinning: number;
  firstMoves: number;
  /** quota di posizioni patte (si può girare in tondo). */
  drawShare: number;
  /** nelle posizioni vincenti: quota media di mosse che mantengono la vittoria (bassa = serve precisione). */
  precision: number;
  /** quota di posizioni vincenti in cui c'è UNA sola mossa che vince. */
  onlyMoveShare: number;
  /** quota di posizioni dopo l'apertura vinte da chi muove. */
  winShare: number;
}

/** Numero massimo di posizioni da analizzare (oltre si rinuncia all'analisi esatta). */
export const MAX_STATES = 600_000;
export const MAX_EDGES = 25_000_000;

const pow6 = (n: number) => 6 ** n;

/** Come si scrive una posizione: altezza, spostamenti (limite + 1 valori, 1 se senza limite), teste che dormono (n + 1 valori, 1 se non si dorme). */
export interface Layout {
  n: number;
  limit: number;
  L: number;
  S: number;
}
export const layoutOf = (rules: LabRules, n: number): Layout => {
  const limit = rules.shift === 'none' ? 0 : rules.shiftLimit;
  return { n, limit, L: limit > 0 ? limit + 1 : 1, S: rules.shiftSleep && rules.shift !== 'none' ? n + 1 : 1 };
};

function encode(lay: Layout, o: readonly number[], opening: boolean, sm: number, so: number, sleeper: number): number {
  let x = 0;
  for (let i = lay.n - 1; i >= 0; i--) x = x * 6 + o[i];
  return (((x * 2 + (opening ? 1 : 0)) * lay.L + sm) * lay.L + so) * lay.S + (lay.S > 1 ? sleeper + 1 : 0);
}

/** Codice della posizione per chi muove. */
export function codeOf(s: Pick<LabState, 'o' | 'opening' | 'shifts' | 'cur' | 'sleeper'>, lay: Layout): number {
  const sm = lay.limit > 0 ? s.shifts[s.cur] : 0;
  const so = lay.limit > 0 ? s.shifts[s.cur === 0 ? 1 : 0] : 0;
  return encode(lay, s.o, s.opening, sm, so, s.sleeper ?? -1);
}

function decode(code: number, lay: Layout): { o: number[]; opening: boolean; sm: number; so: number; sleeper: number } {
  const sl = code % lay.S;
  code = (code - sl) / lay.S;
  const so = code % lay.L;
  code = (code - so) / lay.L;
  const sm = code % lay.L;
  code = (code - sm) / lay.L;
  const opening = code % 2 === 1;
  let x = (code - (opening ? 1 : 0)) / 2;
  const o: number[] = [];
  for (let i = 0; i < lay.n; i++) {
    o.push(x % 6);
    x = Math.floor(x / 6);
  }
  return { o, opening, sm, so, sleeper: lay.S > 1 ? sl - 1 : -1 };
}

/** È una posizione dell'apertura? */
const openingOf = (code: number, lay: Layout): boolean => Math.floor(code / (lay.L * lay.L * lay.S)) % 2 === 1;

/**
 * Le posizioni successive e l'esito immediato della mossa: 1 vince subito, −1 perde subito, 0 si continua. Di norma il codice è per
 * l'avversario (che muove dopo); con `same` è ancora per chi ha mosso: l'avversario non aveva mosse e ha saltato il turno.
 */
function successors(rules: LabRules, code: number, lay: Layout, cb: (next: number, res: number, same?: boolean) => void): void {
  const n = lay.n;
  const { o, opening, sm, so, sleeper } = decode(code, lay);
  if (opening) {
    for (let p = 0; p < n; p++)
      for (let k = 1; k <= OPEN_MAX - o[p]; k++) {
        const o2 = o.slice();
        o2[p] += k;
        cb(encode(lay, o2, o2.some((v) => v === 0), so, sm, -1), 0);
      }
    return;
  }
  for (const g of movableGroups(o, sleeper))
    for (let k = 1; k <= g.max; k++) {
      const o2 = o.slice();
      for (let j = g.lo; j <= g.hi; j++) o2[j] = mod6(o2[j] + k);
      // totem completo mentre una testa dorme: vince chi l'ha addormentata, cioè perde chi muove
      cb(encode(lay, o2, false, so, sm, -1), o2.every((v) => v === 0) ? (sleeper >= 0 ? -1 : 1) : 0);
    }
  if (rules.shift !== 'none' && sleeper < 0 && (lay.limit <= 0 || sm < lay.limit))
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (!shiftAllowed(rules, o, i, j)) continue;
        const o2 = shiftIds(n, i, j).map((k) => o[k]);
        const sm2 = lay.limit > 0 ? sm + 1 : 0;
        if (o2.every((v) => v === 0)) cb(0, 1);
        // la testa spostata dorme: se l'avversario non ha rotazioni (mentre dorme non si sposta niente) salta il turno e la testa si sveglia
        else if (lay.S > 1 && movableGroups(o2, j).length === 0) cb(encode(lay, o2, false, sm2, so, -1), 0, true);
        else cb(encode(lay, o2, false, so, sm2, lay.S > 1 ? j : -1), 0);
      }
}

/** Analisi esatta (null se le posizioni sono troppe). `progress` riceve una frazione 0..1. */
export function solve(rules: LabRules, n: number, start: LabState, progress?: (f: number) => void): Solution | null {
  const lay = layoutOf(rules, n);
  const size = pow6(n) * 2 * lay.L * lay.L * lay.S;
  const index = new Int32Array(size).fill(-1);
  const codes: number[] = [];
  // archi: per ogni posizione l'elenco dei successori (codice negativo −1−x = la mossa vince subito)
  let tgt = new Int32Array(1 << 20);
  let same = new Uint8Array(1 << 20);
  let edges = 0;
  const off: number[] = [0];
  const startCode = codeOf(start, lay);
  index[startCode] = 0;
  codes.push(startCode);
  for (let q = 0; q < codes.length; q++) {
    if (codes.length > MAX_STATES || edges > MAX_EDGES) return null;
    successors(rules, codes[q], lay, (nx, res, sm) => {
      if (edges >= tgt.length) {
        const t2 = new Int32Array(tgt.length * 2);
        t2.set(tgt);
        tgt = t2;
        const s2 = new Uint8Array(same.length * 2);
        s2.set(same);
        same = s2;
      }
      same[edges] = sm ? 1 : 0;
      if (res !== 0) tgt[edges++] = res > 0 ? -1 : -2;
      else {
        if (index[nx] < 0) {
          index[nx] = codes.length;
          codes.push(nx);
        }
        tgt[edges++] = index[nx];
      }
    });
    off.push(edges);
    if (progress && q % 5000 === 0) progress(Math.min(0.5, q / Math.max(1, codes.length) / 2));
  }
  const N = codes.length;
  // predecessori
  const pc = new Int32Array(N + 1);
  for (let e = 0; e < edges; e++) if (tgt[e] >= 0) pc[tgt[e] + 1]++;
  for (let i = 0; i < N; i++) pc[i + 1] += pc[i];
  const pred = new Int32Array(pc[N]);
  const predSame = new Uint8Array(pc[N]);
  const fill = pc.slice(0, N);
  for (let u = 0; u < N; u++)
    for (let e = off[u]; e < off[u + 1]; e++)
      if (tgt[e] >= 0) {
        predSame[fill[tgt[e]]] = same[e];
        pred[fill[tgt[e]]++] = u;
      }
  const value = new Int8Array(N);
  const depth = new Int32Array(N);
  const left = new Int32Array(N);
  const queue = new Int32Array(N);
  let qh = 0;
  let qt = 0;
  for (let u = 0; u < N; u++) {
    left[u] = off[u + 1] - off[u];
    // (non succede: chi resterebbe senza mosse salta il turno già nell'arco che ci porta)
    if (left[u] === 0) return null;
    let win = false;
    for (let e = off[u]; e < off[u + 1]; e++) {
      if (tgt[e] === -1) win = true; // una mossa che vince subito: chi muove vince in 1
      else if (tgt[e] === -2) left[u]--; // una mossa che perde subito (totem completo mentre una testa dorme)
    }
    if (win) {
      value[u] = 1;
      depth[u] = 1;
      queue[qt++] = u;
    } else if (left[u] === 0) {
      value[u] = -1;
      depth[u] = 1;
      queue[qt++] = u;
    }
  }
  while (qh < qt) {
    const u = queue[qh++];
    for (let k = pc[u]; k < pc[u + 1]; k++) {
      const p = pred[k];
      if (value[p] !== 0) continue;
      // valore di u per chi muove in p: opposto, tranne dopo un turno saltato (muove ancora lui)
      if ((predSame[k] ? -value[u] : value[u]) === -1) {
        value[p] = 1;
        depth[p] = depth[u] + 1;
        queue[qt++] = p;
      } else if (--left[p] === 0) {
        value[p] = -1;
        depth[p] = depth[u] + 1;
        queue[qt++] = p;
      }
    }
    if (progress && qh % 20000 === 0) progress(0.5 + (qh / N) * 0.5);
  }
  progress?.(1);
  return { n, lay, index, value, depth, codes: Int32Array.from(codes), edges };
}

/** Statistiche della soluzione. */
export function exactStats(rules: LabRules, sol: Solution): ExactStats {
  const N = sol.codes.length;
  let play = 0;
  let edgesPlay = 0;
  let draws = 0;
  let wins = 0;
  let winsPlay = 0;
  let precSum = 0;
  let only = 0;
  for (let u = 0; u < N; u++) {
    const opening = openingOf(sol.codes[u], sol.lay);
    let total = 0;
    let good = 0;
    successors(rules, sol.codes[u], sol.lay, (nx, res, sm) => {
      total++;
      if (res > 0 || (res === 0 && sol.value[sol.index[nx]] === (sm ? 1 : -1))) good++;
    });
    if (!opening) {
      play++;
      edgesPlay += total;
      if (sol.value[u] === 1) winsPlay++;
    }
    if (sol.value[u] === 0) draws++;
    if (sol.value[u] === 1) {
      wins++;
      precSum += good / total;
      if (good === 1) only++;
    }
  }
  const v0 = sol.value[0];
  let firstWinning = 0;
  let firstMoves = 0;
  successors(rules, sol.codes[0], sol.lay, (nx, res, sm) => {
    firstMoves++;
    if (res > 0 || (res === 0 && sol.value[sol.index[nx]] === (sm ? 1 : -1))) firstWinning++;
  });
  return {
    states: N,
    playStates: play,
    branching: sol.edges / N,
    branchingPlay: play ? edgesPlay / play : 0,
    startValue: v0 === 1 ? 'first' : v0 === -1 ? 'second' : 'draw',
    perfectLength: v0 === 0 ? null : sol.depth[0],
    firstWinning,
    firstMoves,
    drawShare: draws / N,
    precision: wins ? precSum / wins : 0,
    onlyMoveShare: wins ? only / wins : 0,
    winShare: play ? winsPlay / play : 0,
  };
}

/** Valore di una mossa con la tavola esatta: per chi la gioca 1 vince, −1 perde, 0 patta; `depth` = mosse alla fine. */
export function moveValue(sol: Solution, s: LabState, next: LabState): { value: number; depth: number } {
  if (next.winner !== -1) return { value: next.winner === s.cur ? 1 : -1, depth: 0 };
  const u = sol.index[codeOf(next, sol.lay)];
  if (u < 0) return { value: 0, depth: 0 };
  // dopo un turno saltato muove ancora lo stesso giocatore
  const sign = next.cur === s.cur ? 1 : -1;
  return { value: sign * sol.value[u], depth: sol.depth[u] };
}

/** Mossa perfetta: vince il prima possibile, perde il più tardi possibile, altrimenti tiene la patta. */
export function perfectMove(rules: LabRules, sol: Solution, s: LabState, rand: () => number, apply: (s: LabState, m: LabMove) => LabState): LabMove {
  let best: LabMove[] = [];
  let bestScore = -Infinity;
  for (const m of labMoves(rules, s)) {
    const { value, depth } = moveValue(sol, s, apply(s, m));
    const score = value === 1 ? 1e6 - depth : value === 0 ? 0 : -1e6 + depth;
    if (score > bestScore) {
      bestScore = score;
      best = [m];
    } else if (score === bestScore) best.push(m);
  }
  return best[Math.floor(rand() * best.length)];
}

export { LAB_LEVELS, labBotMove };
