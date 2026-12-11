/**
 * Analisi esatta di un regolamento del laboratorio: tutte le posizioni raggiungibili dalla partenza, e per ognuna se chi muove vince,
 * perde o se la Luna può durare per sempre (patta, solo con «Sposta»), con quante mosse.
 *
 * Il gioco è imparziale (le mosse non dipendono da chi muove), quindi una posizione è: orientamenti, apertura in corso e, se gli
 * spostamenti sono limitati, quanti ne hanno fatti chi muove e l'altro. Analisi a ritroso (retrograda): dalle posizioni finali si risale;
 * quelle che restano senza valore sono patte (si gira in tondo). Chi vince sceglie la vittoria più rapida, chi perde resiste il più a lungo.
 */
import { LAB_LEVELS, labApply, labBotMove, labMoves, restOf, type LabMove, type LabRules, type LabState } from './engine';

export interface Solution {
  n: number;
  lay: Layout;
  /** codice → indice della posizione (−1 = non raggiungibile): tabella piena se i codici sono pochi, altrimenti una mappa. */
  index: Int32Array | Map<number, number>;
  /** valore per chi muove: 1 vince, −1 perde, 0 patta. */
  value: Int8Array;
  /** mosse alla fine con il gioco migliore (vincere presto, perdere tardi). */
  depth: Int32Array;
  codes: Float64Array;
  edges: number;
}

/** Indice della posizione con quel codice (−1 = non raggiunta). */
export const indexOf = (sol: Pick<Solution, 'index'>, code: number): number => (sol.index instanceof Map ? (sol.index.get(code) ?? -1) : sol.index[code]);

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
  /** quota di posizioni (dopo l'apertura) in cui la scelta conta: non tutte le mosse portano allo stesso risultato. */
  matters: number;
  /** quota media di mosse che non peggiorano il risultato (dopo l'apertura): bassa = gioco severo con gli errori. */
  safeShare: number;
  /** durata media della Luna col gioco perfetto da tutte le posizioni decise (mosse alla fine). */
  avgDepth: number;
  /** durata massima col gioco perfetto (la posizione più lunga da risolvere). */
  maxDepth: number;
  /** Solo nel generatore, se misurato con le partite tra bot: scala Elo (Casuale, Facile, Medio, Perfetto) e errori per mossa del Medio. */
  elo?: number[];
  mediumErr?: number;
}

/** Numero massimo di posizioni da analizzare (oltre si rinuncia all'analisi esatta). */
export const MAX_STATES = 600_000;
export const MAX_EDGES = 25_000_000;

const pow6 = (n: number) => 6 ** n;

/**
 * Come si scrive una posizione: altezza, spostamenti (limite + 1 valori, 1 se senza limite), testa che dorme (n + 1 valori, 1 se non si
 * dorme), posto dell'aquila (n valori, 1 se l'aquila non ha regole sue).
 */
export interface Layout {
  n: number;
  limit: number;
  L: number;
  S: number;
  E: number;
  /** Magie: valori per le Magie in mano a ciascuno (Magie + 1) e stato delle teste (4^n: libera, già colpita, dorme, arrabbiata); 1 se senza Magie. */
  T: number;
  H: number;
  /** Posto del gufo (n valori, 1 se non conta: si spostano tutte). */
  B: number;
  /** Freno sulla testa appena spostata: testa spostata da chi muove / dall'avversario nell'ultima mossa (n + 1 valori, 1 se non conta). */
  RM: number;
  RO: number;
}
export const layoutOf = (rules: LabRules, n: number): Layout => {
  const limit = rules.shift === 'none' ? 0 : rules.shiftLimit;
  const mg = rules.magic ?? 0;
  return {
    n,
    limit,
    L: limit > 0 ? limit + 1 : 1,
    S: rules.shiftSleep && rules.shift !== 'none' ? n + 1 : 1,
    E: rules.shift !== 'none' && ((rules.eagle ?? 'free') !== 'free' || rules.shiftWho === 'birds') ? n : 1,
    B: rules.shift !== 'none' && rules.shiftWho === 'birds' ? n : 1,
    T: mg > 0 ? mg + 1 : 1,
    H: mg > 0 ? 4 ** n : 1,
    RM: restOf(rules) === 'mine' || restOf(rules) === 'both' ? n + 1 : 1,
    // l'ultima dell'avversario serve sempre: con 'next' per chi muove ora, con 'mine' all'avversario quando tocca a lui
    RO: restOf(rules) !== 'none' ? n + 1 : 1,
  };
};
/** Quanti codici diversi dopo orientamenti e apertura. */
const tail = (lay: Layout): number => lay.L * lay.L * lay.S * lay.E * lay.B * lay.RM * lay.RO * lay.T * lay.T * lay.H;

interface Extra {
  kM: number;
  kO: number;
  fx: number;
  zz: number;
  aa: number;
}
function encode(lay: Layout, o: readonly number[], opening: boolean, sm: number, so: number, sleeper: number, eagle: number, x2?: Extra, rm = -1, ro = -1, owl = 0): number {
  let x = 0;
  for (let i = lay.n - 1; i >= 0; i--) x = x * 6 + o[i];
  const c0 = ((((x * 2 + (opening ? 1 : 0)) * lay.L + sm) * lay.L + so) * lay.S + (lay.S > 1 ? sleeper + 1 : 0)) * lay.E + (lay.E > 1 ? eagle : 0);
  const c1 = c0 * lay.B + (lay.B > 1 ? owl : 0);
  const c = (c1 * lay.RM + (lay.RM > 1 ? rm + 1 : 0)) * lay.RO + (lay.RO > 1 ? ro + 1 : 0);
  if (lay.T === 1) return c;
  let h = 0;
  for (let i = lay.n - 1; i >= 0; i--) h = h * 4 + ((x2!.aa >> i) & 1 ? 3 : (x2!.zz >> i) & 1 ? 2 : (x2!.fx >> i) & 1 ? 1 : 0);
  return ((c * lay.T + x2!.kM) * lay.T + x2!.kO) * lay.H + h;
}

/** Codice della posizione per chi muove. */
export function codeOf(s: Pick<LabState, 'o' | 'opening' | 'shifts' | 'cur' | 'sleeper' | 'perm' | 'tok' | 'fx' | 'zz' | 'aa' | 'moved'>, lay: Layout): number {
  const owl = lay.B > 1 ? s.perm.indexOf(lay.n - 2) : 0;
  const sm = lay.limit > 0 ? s.shifts[s.cur] : 0;
  const so = lay.limit > 0 ? s.shifts[s.cur === 0 ? 1 : 0] : 0;
  const x2 = lay.T > 1 ? { kM: s.tok?.[s.cur] ?? 0, kO: s.tok?.[s.cur === 0 ? 1 : 0] ?? 0, fx: s.fx ?? 0, zz: s.zz ?? 0, aa: s.aa ?? 0 } : undefined;
  const rm = s.moved?.[s.cur] ?? -1;
  const ro = s.moved?.[s.cur === 0 ? 1 : 0] ?? -1;
  return encode(lay, s.o, s.opening, sm, so, s.sleeper ?? -1, lay.E > 1 ? s.perm.indexOf(lay.n - 1) : 0, x2, rm, ro, owl);
}

/** La posizione come stato del motore, con chi muove = giocatore 0. Degli animali conta solo dove sta l'aquila. */
function stateOf(code: number, lay: Layout): LabState {
  let x2: Pick<LabState, 'tok' | 'fx' | 'zz' | 'aa'> = {};
  if (lay.T > 1) {
    let h = code % lay.H;
    code = (code - h) / lay.H;
    let fx = 0;
    let zz = 0;
    let aa = 0;
    for (let i = 0; i < lay.n; i++, h = Math.floor(h / 4)) {
      const d = h % 4;
      if (d) fx |= 1 << i;
      if (d === 2) zz |= 1 << i;
      if (d === 3) aa |= 1 << i;
    }
    const kO = code % lay.T;
    code = (code - kO) / lay.T;
    const kM = code % lay.T;
    code = (code - kM) / lay.T;
    x2 = { tok: [kM, kO], fx, zz, aa };
  }
  const ro = code % lay.RO;
  code = (code - ro) / lay.RO;
  const rm = code % lay.RM;
  code = (code - rm) / lay.RM;
  const ow = code % lay.B;
  code = (code - ow) / lay.B;
  const ea = code % lay.E;
  code = (code - ea) / lay.E;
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
  const eaglePos = lay.E > 1 ? ea : lay.n - 1;
  // con gli uccelli conta anche il posto del gufo (le altre teste sono uguali: si mettono in ordine)
  const owlPos = lay.B > 1 ? ow : -1;
  let other = 0;
  const perm = o.map((_, i) => (i === eaglePos ? lay.n - 1 : i === owlPos ? lay.n - 2 : other++));
  const moved: Pick<LabState, 'moved'> = lay.RM > 1 || lay.RO > 1 ? { moved: [lay.RM > 1 ? rm - 1 : -1, lay.RO > 1 ? ro - 1 : -1] } : {};
  return { o, perm, opening, cur: 0, ply: 0, winner: -1, draw: false, shifts: [sm, so], last: null, sleeper: lay.S > 1 ? sl - 1 : -1, ...x2, ...moved };
}

/** È una posizione dell'apertura? */
const openingOf = (code: number, lay: Layout): boolean => Math.floor(code / tail(lay)) % 2 === 1;

/**
 * Le posizioni successive e l'esito immediato della mossa: 1 vince subito, −1 perde subito, 2 patta subito (totem bloccato), 0 si
 * continua. Di norma il codice è per l'avversario (che muove dopo); con `same` è ancora per chi ha mosso (l'avversario ha saltato il turno).
 * Le mosse le dà il motore stesso: le regole stanno in un posto solo.
 */
function successors(rules: LabRules, code: number, lay: Layout, cb: (next: number, res: number, same?: boolean) => void): void {
  const s = stateOf(code, lay);
  for (const m of labMoves(rules, s)) {
    const nx = labApply(rules, s, m);
    if (nx.winner !== -1) cb(0, nx.winner === 0 ? 1 : -1);
    else if (nx.draw) cb(0, 2);
    else cb(codeOf(nx, lay), 0, nx.cur === 0);
  }
}

/** Analisi esatta (null se le posizioni sono troppe). `progress` riceve una frazione 0..1. */
export function solve(rules: LabRules, n: number, start: LabState, progress?: (f: number) => void, maxStates = MAX_STATES, maxEdges = MAX_EDGES): Solution | null {
  // Il Balzo non è nel codice della posizione (conta quali animali hanno già balzato e chi è di terra): niente analisi esatta, il Maestro riflette a tempo.
  if (rules.balzo) return null;
  const lay = layoutOf(rules, n);
  const size = pow6(n) * 2 * tail(lay);
  // tabella piena finché sta in memoria; oltre, una mappa (si analizzano comunque al massimo MAX_STATES posizioni)
  const index: Int32Array | Map<number, number> = size <= 20_000_000 ? new Int32Array(size).fill(-1) : new Map<number, number>();
  const get = (c: number): number => (index instanceof Map ? (index.get(c) ?? -1) : index[c]);
  const set = (c: number, v: number): void => void (index instanceof Map ? index.set(c, v) : (index[c] = v));
  const codes: number[] = [];
  // archi: per ogni posizione l'elenco dei successori (codice negativo −1−x = la mossa vince subito)
  let tgt = new Int32Array(1 << 20);
  let same = new Uint8Array(1 << 20);
  let edges = 0;
  const off: number[] = [0];
  const startCode = codeOf(start, lay);
  set(startCode, 0);
  codes.push(startCode);
  for (let q = 0; q < codes.length; q++) {
    if (codes.length > maxStates || edges > maxEdges) return null;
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
      if (res !== 0) tgt[edges++] = res === 1 ? -1 : res === -1 ? -2 : -3;
      else {
        let ix = get(nx);
        if (ix < 0) {
          ix = codes.length;
          set(nx, ix);
          codes.push(nx);
        }
        tgt[edges++] = ix;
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
  return { n, lay, index, value, depth, codes: Float64Array.from(codes), edges };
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
  let matters = 0;
  let safeSum = 0;
  let depthSum = 0;
  let decided = 0;
  let maxDepth = 0;
  for (let u = 0; u < N; u++) {
    const opening = openingOf(sol.codes[u], sol.lay);
    let total = 0;
    let good = 0;
    let safe = 0;
    let seen = 0;
    successors(rules, sol.codes[u], sol.lay, (nx, res, sm) => {
      total++;
      // risultato della mossa per chi muove: 1 vince, −1 perde, 0 patta
      const out = res === 1 ? 1 : res === -1 ? -1 : res === 2 ? 0 : (sm ? 1 : -1) * sol.value[indexOf(sol, nx)];
      if (out === 1) good++;
      if (out === sol.value[u]) safe++;
      seen |= 1 << (out + 1);
    });
    if (sol.value[u] !== 0) {
      decided++;
      depthSum += sol.depth[u];
      if (sol.depth[u] > maxDepth) maxDepth = sol.depth[u];
    }
    if (!opening) {
      play++;
      edgesPlay += total;
      if (sol.value[u] === 1) winsPlay++;
      if (seen !== 1 && seen !== 2 && seen !== 4) matters++;
      safeSum += total ? safe / total : 0;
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
    if (res === 1 || (res === 0 && sol.value[indexOf(sol, nx)] === (sm ? 1 : -1))) firstWinning++;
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
    matters: play ? matters / play : 0,
    safeShare: play ? safeSum / play : 0,
    avgDepth: decided ? depthSum / decided : 0,
    maxDepth,
  };
}

/** Valore di una mossa con la tavola esatta: per chi la gioca 1 vince, −1 perde, 0 patta; `depth` = mosse alla fine. */
export function moveValue(sol: Solution, s: LabState, next: LabState): { value: number; depth: number } {
  if (next.winner !== -1) return { value: next.winner === s.cur ? 1 : -1, depth: 0 };
  if (next.blocked) return { value: 0, depth: 0 };
  const u = indexOf(sol, codeOf(next, sol.lay));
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
