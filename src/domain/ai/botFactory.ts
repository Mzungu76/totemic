/**
 * Fabbrica dei bot. Ogni livello usa un algoritmo diverso, non una percentuale
 * di errore sullo stesso algoritmo:
 *
 *  1 Cucciolo    — sceglie un gruppo a caso, poi un numero di scatti legale a caso.
 *  2 Esploratore — vittoria immediata se c'è; altrimenti euristica a 1 ply che evita
 *                  di lasciare una vittoria immediata al giocatore successivo.
 *  3 Stratega    — look-ahead di 2 semimosse (propria mossa + risposta) con valutazione
 *                  che riconosce le vittorie immediate: negamax (2 giocatori) o Max-n (3-6)
 *                  con stima della probabilità di vittoria alle foglie.
 *  4 Sciamano    — iterative deepening alpha-beta con tabella di trasposizione e
 *                  ordinamento delle mosse; per 3-6 giocatori ricerca "paranoid".
 *  5 Maestro     — solver esatto fino a fine partita (DAG di profondità ≤ 6):
 *                  vinto/perso esatto per 2 giocatori, Max-n esatto con spareggio
 *                  uniforme per 3-6. Nella variante con cicli usa l'analisi retrograda.
 *
 * Nessun accesso al DOM, nessun servizio esterno: solo lo stato pubblico.
 * Deterministico a parità di stato e seed.
 */
import type { BotLevel, GameState, MoveInput } from '../model/types';
import { createRng, hashString, type Rng } from '../model/rng';
import { getStateHash } from '../model/state';
import { getLegalMoves } from '../rules/legalMoves';
import { validateMove } from '../rules/applyMove';
import { WIN_CODE, childrenOf, hasImmediateWin, stateCode, toCompactRules, type Child, type CompactRules } from './compact';
import { classify, estimateMoverWin, features, type PositionClass } from './evaluation';
import { MAXN_EPS, retrogradeTwoPlayer, rootWinVsRandom, solveMaxN, solveTwoPlayer, shiftFromChild, winVector, type RetroOutcome } from './exactSolver';
import { maxNSearch } from './maxN';
import { teamSearch } from './minimax';

export interface BotLevelInfo {
  level: BotLevel;
  name: string;
  description: string;
}

export const BOT_LEVELS: readonly BotLevelInfo[] = [
  { level: 1, name: 'Cucciolo', description: 'Gioca d’istinto: sceglie un gruppo a caso.' },
  { level: 2, name: 'Esploratore', description: 'Coglie le vittorie e evita di regalarle subito.' },
  { level: 3, name: 'Stratega', description: 'Prevede la risposta dell’avversario.' },
  { level: 4, name: 'Sciamano', description: 'Ricerca profonda con potatura e memoria.' },
  { level: 5, name: 'Maestro del Totem', description: 'Calcola la partita fino alla fine.' },
];

export interface BotOptions {
  /** Seed aggiuntivo per gli spareggi (default: seed della partita). */
  seed?: number;
  /** Budget di tempo in ms per i livelli 4-5 (default 1500). */
  timeBudgetMs?: number;
  /** Budget di nodi per il livello 4 (default 60 000): rende il benchmark deterministico. */
  maxNodes?: number;
}

export interface BotDecision {
  move: MoveInput | null;
  level: BotLevel;
  reason: string;
  assessment: PositionClass;
  nodes: number;
  elapsedMs: number;
}

export function chooseBotMove(state: GameState, level: BotLevel, options: BotOptions = {}): BotDecision {
  const t0 = now();
  const base = { level, nodes: 0, assessment: 'neutral' as PositionClass };
  if (state.status !== 'playing') {
    return { ...base, move: null, reason: 'La partita è terminata.', elapsedMs: 0 };
  }
  const rules = toCompactRules(state.rulesConfig);
  const code = stateCode(state);
  const n = state.players.length;
  const rng = createRng(hashString(`${getStateHash(state)}|${level}|${options.seed ?? state.seed}`));
  const kids = childrenOf(code, rules);
  if (kids.length === 0) {
    return { ...base, move: null, reason: 'Nessuna mossa legale disponibile.', elapsedMs: now() - t0 };
  }

  let pick: { child: Child; nodes: number; assessment: PositionClass; reason: string } | null = null;
  switch (level) {
    case 1:
      return finish(state, level1(state, rng), { ...base, reason: 'Scelta casuale.' }, t0);
    case 2:
      pick = level2(code, kids, n, rules, rng);
      break;
    case 3:
      pick = level3(code, kids, n, rules, rng);
      break;
    case 4:
      pick = level4(code, n, rules, rng, options);
      break;
    case 5:
      pick = level5(code, kids, n, rules, rng, options);
      break;
  }
  const move = pick ? toMoveInput(state, pick.child) : null;
  return finish(
    state,
    move,
    { level, nodes: pick?.nodes ?? 0, assessment: pick?.assessment ?? 'neutral', reason: pick?.reason ?? '' },
    t0,
  );
}

function finish(
  state: GameState,
  move: MoveInput | null,
  info: Omit<BotDecision, 'move' | 'elapsedMs'>,
  t0: number,
): BotDecision {
  // Rete di sicurezza: il bot non restituisce mai una mossa che il motore rifiuta.
  if (move && !validateMove(state, move).valid) {
    const legal = getLegalMoves(state)[0];
    move = legal ? { selectedBlockId: legal.selectedBlockId, steps: legal.steps } : null;
    info = { ...info, reason: `${info.reason} (correzione di sicurezza)` };
  }
  return { ...info, move, elapsedMs: now() - t0 };
}

function toMoveInput(state: GameState, c: Child): MoveInput {
  return { selectedBlockId: state.blocks[c.index].blockId, steps: c.steps };
}

// ── Livello 1 ────────────────────────────────────────────────────────────────
function level1(state: GameState, rng: Rng): MoveInput | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;
  const groups = [...new Set(legal.map((m) => m.selectedBlockId))];
  const g = groups[rng.int(groups.length)];
  const options = legal.filter((m) => m.selectedBlockId === g);
  const m = options[rng.int(options.length)];
  return { selectedBlockId: m.selectedBlockId, steps: m.steps };
}

// ── Livello 2 ────────────────────────────────────────────────────────────────
function level2(code: number, kids: Child[], n: number, rules: CompactRules, rng: Rng) {
  const win = kids.find((k) => k.child === WIN_CODE);
  if (win) return { child: win, nodes: kids.length, assessment: 'immediate-win' as const, reason: 'Vittoria immediata.' };
  const best = heuristicPick(kids, rules, rng);
  const p = estimateMoverWin(code, n, rules);
  return { child: best, nodes: kids.length, assessment: classify(p, n, false), reason: 'Euristica con controllo della risposta.' };
}

/**
 * Euristica del livello 2, usata anche come spareggio dai livelli 3-4:
 * evita di lasciare una vittoria immediata al successivo, preferisce molti gruppi
 * mobili, gruppi piccoli e poche opportunità di fusione multipla per l'avversario.
 */
function heuristicScore(k: Child, rules: CompactRules): number {
  const gives = hasImmediateWin(k.child, rules);
  const f = features(k.child);
  const fusions = childrenOf(k.child, rules).filter((c) => c.newLocks >= 2).length;
  return (gives ? -10 : 0) + 0.3 * f.movableGroups - 0.1 * f.largestMovable - 0.05 * fusions;
}

function heuristicPick(kids: Child[], rules: CompactRules, rng: Rng, jitter = 0.5): Child {
  let best = kids[0];
  let bestScore = -Infinity;
  for (const k of kids) {
    const score = heuristicScore(k, rules) + rng.next() * jitter;
    if (score > bestScore) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

// ── Livello 3 ────────────────────────────────────────────────────────────────
/** Look-ahead del livello 3: la propria mossa e la risposta dell'avversario. */
const L3_DEPTH = 2;
function level3(code: number, kids: Child[], n: number, rules: CompactRules, rng: Rng) {
  const win = kids.find((k) => k.child === WIN_CODE);
  if (win) return { child: win, nodes: 1, assessment: 'immediate-win' as const, reason: 'Vittoria immediata.' };
  if (n === 2) {
    const r = teamSearch(code, 2, rules, { maxDepth: L3_DEPTH, maxNodes: Number.POSITIVE_INFINITY });
    // Valore [-1,1] → probabilità stimata.
    const child = pickTie(kids, r.rootValues, r.value, rng, rules) ?? r.best!;
    return { child, nodes: r.nodes, assessment: classify((r.value + 1) / 2, 2, false), reason: 'Look-ahead di 2 semimosse.' };
  }
  const r = maxNSearch(code, n, rules, L3_DEPTH);
  const values = new Map([...r.rootVectors].map(([c, v]) => [c, v[0]]));
  const child = pickTie(kids, values, r.vector[0], rng, rules) ?? r.best!;
  return { child, nodes: r.nodes, assessment: classify(r.vector[0], n, false), reason: 'Max-n a 2 semimosse.' };
}

// ── Livello 4 ────────────────────────────────────────────────────────────────
function level4(code: number, n: number, rules: CompactRules, rng: Rng, options: BotOptions) {
  const kids = childrenOf(code, rules);
  const r = teamSearch(code, n, rules, {
    maxDepth: n === 2 ? 4 : Math.min(n + 1, 5),
    maxNodes: options.maxNodes ?? 60_000,
    deadline: Date.now() + (options.timeBudgetMs ?? 1500),
  });
  const child = pickTie(kids, r.rootValues, r.value, rng, rules) ?? r.best ?? kids[0];
  const immediate = child.child === WIN_CODE;
  return {
    child,
    nodes: r.nodes,
    assessment: classify((r.value + 1) / 2, 2, immediate),
    reason: `${n === 2 ? 'Alpha-beta' : 'Paranoid alpha-beta'}, profondità ${r.depthReached}.`,
  };
}

// ── Livello 5 ────────────────────────────────────────────────────────────────
const retroCache = new Map<string, RetroOutcome[]>();

function level5(code: number, kids: Child[], n: number, rules: CompactRules, rng: Rng, options: BotOptions) {
  const win = kids.find((k) => k.child === WIN_CODE);
  if (win) return { child: win, nodes: 1, assessment: 'immediate-win' as const, reason: 'Vittoria immediata.' };

  if (!rules.mustCreateLockPerMove) {
    if (n !== 2) return level4(code, n, rules, rng, { ...options, maxNodes: (options.maxNodes ?? 60_000) * 4 });
    const key = `${rules.maxStepsPerMove}:${rules.stopOnFirstLock ? 1 : 0}`;
    let table = retroCache.get(key);
    if (!table) retroCache.set(key, (table = retrogradeTwoPlayer(rules)));
    const rank = (c: Child) => (table![c.child] === 'loss' ? 2 : table![c.child] === 'draw' ? 1 : 0);
    const bestRank = Math.max(...kids.map(rank));
    const tied = kids.filter((k) => rank(k) === bestRank);
    const assessment: PositionClass = bestRank === 2 ? 'favorable' : bestRank === 1 ? 'neutral' : 'lost';
    return { child: tied[rng.int(tied.length)], nodes: kids.length, assessment, reason: 'Analisi retrograda esatta.' };
  }

  if (n === 2) {
    // Vittoria: la più rapida. Sconfitta: la più lunga, poi quella che lascia
    // all'avversario più occasioni di sbagliare.
    let best: Child | null = null;
    let bestKey = -Infinity;
    for (const k of kids) {
      const v = solveTwoPlayer(k.child, rules);
      let key: number;
      if (!v.win) key = 1000 - v.distance;
      else {
        const replies = childrenOf(k.child, rules);
        const mistakes = replies.filter((r) => r.child !== WIN_CODE && solveTwoPlayer(r.child, rules).win).length;
        // Priorità: probabilità che l'avversario sbagli, poi la sconfitta più lontana.
        key = (mistakes / Math.max(1, replies.length)) * 100 + v.distance;
      }
      key += rng.next() * 1e-6;
      if (key > bestKey) {
        bestKey = key;
        best = k;
      }
    }
    const winning = bestKey >= 900;
    return {
      child: best!,
      nodes: kids.length,
      assessment: winning ? ('favorable' as const) : ('lost' as const),
      reason: winning ? 'Vittoria forzata calcolata.' : 'Posizione persa con gioco perfetto: massimizza le occasioni di errore.',
    };
  }

  const vectors = kids.map((k) => (k.child === WIN_CODE ? winVector(n) : shiftFromChild(solveMaxN(k.child, n, rules))));
  const bestVal = Math.max(...vectors.map((v) => v[0]));
  const tied = kids.filter((_, i) => vectors[i][0] >= bestVal - MAXN_EPS);
  // Spareggio esatto: probabilità di vittoria contro avversari imperfetti (casuali).
  let best = tied[0];
  let bestRobust = -1;
  for (const k of tied) {
    const r = rootWinVsRandom(k.child, n, 1 % n, rules) + rng.next() * 1e-9;
    if (r > bestRobust) {
      bestRobust = r;
      best = k;
    }
  }
  return {
    child: best,
    nodes: kids.length,
    assessment: classify(bestVal, n, false),
    reason: 'Max-n esatto; spareggio sulla vittoria contro avversari imperfetti.',
  };
}

/** Tra le mosse con valore di ricerca pari al migliore, spareggia con l'euristica tattica. */
function pickTie(kids: Child[], values: Map<number, number>, best: number, rng: Rng, rules: CompactRules): Child | null {
  const tied = kids.filter((k) => {
    const v = values.get(k.child);
    return v !== undefined && v >= best - 1e-9;
  });
  return tied.length ? heuristicPick(tied, rules, rng, 0.2) : null;
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}
