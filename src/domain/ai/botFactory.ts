/**
 * Fabbrica dei bot. Ogni livello usa un algoritmo diverso, non una percentuale
 * di errore sullo stesso algoritmo:
 *
 *  1 Cucciolo    — sceglie un gruppo a caso, poi un numero di scatti legale a caso.
 *  2 Esploratore — vittoria immediata se c'è; altrimenti euristica a 1 ply che evita
 *                  di lasciare una vittoria immediata al giocatore successivo.
 *  3 Stratega    — look-ahead di 2 semimosse (propria mossa + risposta) con stima della
 *                  probabilità di vittoria: negamax (2 giocatori) o Max-n (3-6).
 *  4 Sciamano    — iterative deepening alpha-beta con tabella di trasposizione e
 *                  ordinamento delle mosse (fino a 6 semimosse, budget di nodi e tempo);
 *                  per 3-6 giocatori ricerca "paranoid".
 *  5 Maestro     — solver esatto fino a fine partita: vinto/perso esatto per 2
 *                  giocatori (equivale alla strategia ottima del Nim), Max-n esatto con
 *                  spareggio contro avversari imperfetti per 3-6.
 *
 * Nessun accesso al DOM, nessun servizio esterno: solo lo stato pubblico.
 * Deterministico a parità di stato e seed.
 */
import type { BotLevel, GameState, MoveInput } from '../model/types';
import { createRng, hashString, type Rng } from '../model/rng';
import { getStateHash } from '../model/state';
import { getLegalMoves } from '../rules/legalMoves';
import { validateMove } from '../rules/applyMove';
import { WIN_CODE, childrenOf, hasImmediateWin, stateCode, type Child } from './compact';
import { classify, estimateMoverWin, estimateVector, features, type PositionClass } from './evaluation';
import { MAXN_EPS, rootWinVsRandom, shiftFromChild, solveMaxN, solveTwoPlayer, winVector } from './exactSolver';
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
  seed?: number;
  /** Budget di tempo in ms per il livello 4 (default 1500). */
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

/** Profondità del livello 3: la propria mossa e la risposta dell'avversario. */
const L3_DEPTH = 2;
/** Profondità massima del livello 4 (iterative deepening). */
const L4_DEPTH = 6;

export function chooseBotMove(state: GameState, level: BotLevel, options: BotOptions = {}): BotDecision {
  const t0 = now();
  if (state.status !== 'playing') {
    return { level, nodes: 0, assessment: 'neutral', move: null, reason: 'La partita è terminata.', elapsedMs: 0 };
  }
  if (!state.startChosen) {
    return { level, nodes: 0, assessment: 'neutral', move: null, reason: 'Prima va scelto chi inizia.', elapsedMs: 0 };
  }
  const code = stateCode(state);
  const n = state.players.length;
  const rng = createRng(hashString(`${getStateHash(state)}|${level}|${options.seed ?? state.seed}`));
  const kids = childrenOf(code);
  if (kids.length === 0) {
    return { level, nodes: 0, assessment: 'neutral', move: null, reason: 'Nessuna mossa legale disponibile.', elapsedMs: now() - t0 };
  }
  if (level === 1) {
    return finish(state, level1(state, rng), { level, nodes: 0, assessment: 'neutral', reason: 'Scelta casuale.' }, t0);
  }
  const pick =
    level === 2 ? level2(code, kids, n, rng) : level === 3 ? level3(code, kids, n, rng) : level === 4 ? level4(code, n, rng, options) : level5(kids, n, rng);
  return finish(state, toMoveInput(state, pick.child), { level, nodes: pick.nodes, assessment: pick.assessment, reason: pick.reason }, t0);
}

interface Pick {
  child: Child;
  nodes: number;
  assessment: PositionClass;
  reason: string;
}

function finish(state: GameState, move: MoveInput | null, info: Omit<BotDecision, 'move' | 'elapsedMs'>, t0: number): BotDecision {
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
/**
 * Euristica del livello 2, usata anche come spareggio dai livelli 3-4: evita di
 * lasciare una vittoria immediata al successivo, preferisce tenere aperti più
 * collegamenti e consumare pochi scatti (lascia più scelte a sé stesso).
 */
function heuristicScore(k: Child): number {
  const gives = hasImmediateWin(k.child);
  const f = features(k.child);
  return (gives ? -10 : 0) + 0.3 * f.movableGroups - 0.1 * k.steps + 0.05 * f.stepsLeft;
}

function heuristicPick(kids: Child[], rng: Rng, jitter = 0.5): Child {
  let best = kids[0];
  let bestScore = -Infinity;
  for (const k of kids) {
    const score = heuristicScore(k) + rng.next() * jitter;
    if (score > bestScore) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

function level2(code: number, kids: Child[], n: number, rng: Rng): Pick {
  const win = kids.find((k) => k.child === WIN_CODE);
  if (win) return { child: win, nodes: kids.length, assessment: 'immediate-win', reason: 'Vittoria immediata.' };
  return { child: heuristicPick(kids, rng), nodes: kids.length, assessment: classify(estimateMoverWin(code, n), n, false), reason: 'Euristica con controllo della risposta.' };
}

// ── Livello 3 ────────────────────────────────────────────────────────────────
function level3(code: number, kids: Child[], n: number, rng: Rng): Pick {
  const win = kids.find((k) => k.child === WIN_CODE);
  if (win) return { child: win, nodes: 1, assessment: 'immediate-win', reason: 'Vittoria immediata.' };
  if (n === 2) {
    const r = teamSearch(code, 2, { maxDepth: L3_DEPTH, maxNodes: Number.POSITIVE_INFINITY });
    const child = pickTie(kids, r.rootValues, r.value, rng) ?? r.best!;
    return { child, nodes: r.nodes, assessment: classify((r.value + 1) / 2, 2, false), reason: 'Look-ahead di 2 semimosse.' };
  }
  const r = maxNSearch(code, n, L3_DEPTH);
  const values = new Map([...r.rootVectors].map(([c, v]) => [c, v[0]]));
  const child = pickTie(kids, values, r.vector[0], rng) ?? r.best!;
  return { child, nodes: r.nodes, assessment: classify(r.vector[0], n, false), reason: 'Max-n a 2 semimosse.' };
}

// ── Livello 4 ────────────────────────────────────────────────────────────────
function level4(code: number, n: number, rng: Rng, options: BotOptions): Pick {
  const kids = childrenOf(code);
  const r = teamSearch(code, n, {
    maxDepth: L4_DEPTH,
    maxNodes: options.maxNodes ?? 60_000,
    deadline: Date.now() + (options.timeBudgetMs ?? 1500),
  });
  const child = pickTie(kids, r.rootValues, r.value, rng) ?? r.best ?? kids[0];
  return {
    child,
    nodes: r.nodes,
    assessment: classify((r.value + 1) / 2, 2, child.child === WIN_CODE),
    reason: `${n === 2 ? 'Alpha-beta' : 'Paranoid alpha-beta'}, profondità ${r.depthReached}.`,
  };
}

// ── Livello 5 ────────────────────────────────────────────────────────────────
function level5(kids: Child[], n: number, rng: Rng): Pick {
  const win = kids.find((k) => k.child === WIN_CODE);
  if (win) return { child: win, nodes: 1, assessment: 'immediate-win', reason: 'Vittoria immediata.' };
  if (n === 2) {
    // Vittoria: la più rapida. Sconfitta: massimizza la probabilità che l'avversario
    // sbagli la risposta, poi la sconfitta più lontana.
    let best: Child | null = null;
    let bestKey = -Infinity;
    for (const k of kids) {
      const v = solveTwoPlayer(k.child);
      let key: number;
      if (!v.win) key = 1000 - v.distance;
      else {
        const replies = childrenOf(k.child);
        const mistakes = replies.filter((r) => r.child !== WIN_CODE && solveTwoPlayer(r.child).win).length;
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
      assessment: winning ? 'favorable' : 'lost',
      reason: winning ? 'Vittoria forzata calcolata.' : 'Posizione persa con gioco perfetto: massimizza le occasioni di errore.',
    };
  }
  const vectors = kids.map((k) => (k.child === WIN_CODE ? winVector(n) : shiftFromChild(solveMaxN(k.child, n))));
  const bestVal = Math.max(...vectors.map((v) => v[0]));
  const tied = kids.filter((_, i) => vectors[i][0] >= bestVal - MAXN_EPS);
  let best = tied[0];
  let bestRobust = -1;
  for (const k of tied) {
    const r = rootWinVsRandom(k.child, n, 1 % n) + rng.next() * 1e-9;
    if (r > bestRobust) {
      bestRobust = r;
      best = k;
    }
  }
  return { child: best, nodes: kids.length, assessment: classify(bestVal, n, false), reason: 'Max-n esatto; spareggio sulla vittoria contro avversari imperfetti.' };
}

/** Tra le mosse con valore di ricerca pari al migliore, spareggia con l'euristica tattica. */
function pickTie(kids: Child[], values: Map<number, number>, best: number, rng: Rng): Child | null {
  const tied = kids.filter((k) => {
    const v = values.get(k.child);
    return v !== undefined && v >= best - 1e-9;
  });
  return tied.length ? heuristicPick(tied, rng, 0.2) : null;
}

// ── Scelta di chi inizia ─────────────────────────────────────────────────────
export interface StartChoice {
  index: number;
  reason: string;
}

/**
 * Il bot che occupa il posto 2 sceglie chi inizia, guardando il Totem (stato pubblico).
 * Per ogni candidato stima la propria probabilità di vittoria se quel giocatore inizia:
 *  1 casuale · 2 euristica a 1 ply · 3 look-ahead di 2 semimosse · 4 ricerca alpha-beta
 *  (2 giocatori) o euristica (3-6) · 5 solver esatto (a 2 giocatori sceglie sempre il
 *  lato vincente: Nim-somma ≠ 0 ⇒ fa iniziare sé stesso, altrimenti l'avversario).
 */
export function chooseStartingPlayer(state: GameState, level: BotLevel, options: BotOptions = {}): StartChoice {
  const n = state.players.length;
  const me = state.chooserIndex;
  const code = stateCode(state);
  const rng = createRng(hashString(`start|${state.seed}|${level}|${options.seed ?? 0}`));
  if (level === 1) return { index: rng.int(n), reason: 'Scelta casuale.' };

  /** Probabilità (stimata) che il chooser vinca se `starter` muove per primo. */
  let moverP: number | null = null; // solo per 2 giocatori: probabilità che chi muove vinca
  let vec: number[] | null = null; // n > 2: vettore relativo a chi muove
  let reason: string;
  if (n === 2) {
    if (level === 5) {
      moverP = solveTwoPlayer(code).win ? 1 : 0;
      reason = 'Calcolo esatto: sceglie il lato vincente.';
    } else if (level === 4) {
      const r = teamSearch(code, 2, { maxDepth: L4_DEPTH, maxNodes: options.maxNodes ?? 60_000, deadline: Date.now() + (options.timeBudgetMs ?? 1500) });
      moverP = (r.value + 1) / 2;
      reason = 'Ricerca alpha-beta.';
    } else if (level === 3) {
      moverP = (teamSearch(code, 2, { maxDepth: L3_DEPTH, maxNodes: Number.POSITIVE_INFINITY }).value + 1) / 2;
      reason = 'Look-ahead di 2 semimosse.';
    } else {
      moverP = estimateMoverWin(code, 2);
      reason = 'Valutazione euristica.';
    }
  } else if (level === 5) {
    vec = solveMaxN(code, n);
    reason = 'Max-n esatto.';
  } else {
    vec = estimateVector(code, n);
    reason = 'Valutazione euristica.';
  }
  const value = (starter: number): number => {
    const rel = (me - starter + n) % n; // turni di distanza del chooser da chi inizia
    if (moverP !== null) return rel === 0 ? moverP : 1 - moverP;
    return vec![rel];
  };
  let best = 0;
  let bestV = -Infinity;
  for (let s = 0; s < n; s++) {
    const v = value(s) + rng.next() * 1e-9;
    if (v > bestV) {
      bestV = v;
      best = s;
    }
  }
  return { index: best, reason };
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}
