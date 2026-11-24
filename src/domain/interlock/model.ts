/**
 * «Nim a incastro» (regole in docs/regole-nim-a-incastro.md).
 *
 * Sei blocchi sopra il Fuoco, ognuno rivolto in una di 6 direzioni (0 = verso il fuoco). Due blocchi vicini che guardano
 * nella stessa direzione sono INCOLLATI per sempre (la base si incolla al fuoco con la direzione 0). Una mossa gira in
 * senso orario un gruppo incollato (e SOLO lui: i blocchi sopra non lo seguono) di 1..max scatti, dove max è il più
 * piccolo tra gli scatti che mancano per allinearsi col blocco SOTTO e quelli che mancano per allinearsi col blocco SOPRA.
 * Chi incolla l'ultimo collegamento vince.
 *
 * Partenza: totem casuale con due regole di costruzione (almeno 4 collegamenti aperti, base non rivolta al fuoco). Per
 * togliere il vantaggio di chi inizia, la PRIMA MOSSA della partita è di un solo scatto: con gioco perfetto chi inizia
 * vince il 53% delle partenze invece dell'86%.
 *
 * Differenza dal Nim classico: lì girano anche tutti i blocchi sopra, quindi ogni collegamento è un mucchio indipendente
 * e vale lo XOR. Qui una mossa tocca due collegamenti insieme e la formula non funziona più.
 *
 * Puro e deterministico dopo il setup: stato piccolo (6^6 posizioni) → solutore esatto con memoria.
 */
import { createRng } from '../model/rng';
import { allLocked, groupBounds, isAnchoredBounds, locksFromOrientations, stepsToAlignment } from '../rules/kernel';
import { mod6 } from '../model/orientation';

export const BLOCKS = 6;

export interface IMove {
  /** Un blocco qualsiasi del gruppo che gira (0 = base): si normalizza al blocco più basso del gruppo. */
  pos: number;
  steps: number;
}

export interface IState {
  o: number[];
  current: 0 | 1;
  turn: number;
  over: boolean;
  winner: -1 | 0 | 1;
  /** Mosse giocate (per la didascalia). */
  log: { player: 0 | 1; move: IMove; gluedBelow: boolean; gluedAbove: boolean }[];
}

/** Estremi del gruppo che contiene `pos` e scatti a ciascun vicino. */
export function groupInfo(o: readonly number[], pos: number): { lo: number; hi: number; below: number; above: number; max: number; anchored: boolean } {
  const locked = locksFromOrientations(o);
  const [lo, hi] = groupBounds(locked, pos);
  const anchored = isAnchoredBounds(locked, lo);
  const below = anchored ? 0 : stepsToAlignment(o, locked, lo);
  const above = hi < BLOCKS - 1 ? mod6(o[hi + 1] - o[hi]) : Infinity;
  return { lo, hi, below, above, max: anchored ? 0 : Math.min(below, above), anchored };
}

export function legalMoves(o: readonly number[]): IMove[] {
  const out: IMove[] = [];
  const locked = locksFromOrientations(o);
  const seen = new Set<number>();
  for (let p = 0; p < BLOCKS; p++) {
    const [lo] = groupBounds(locked, p);
    if (seen.has(lo)) continue;
    seen.add(lo);
    const g = groupInfo(o, lo);
    for (let k = 1; k <= g.max; k++) out.push({ pos: lo, steps: k });
  }
  return out;
}

/** Orientamenti dopo la mossa (senza controllare la legalità). */
export function turnGroup(o: readonly number[], m: IMove): number[] {
  const { lo, hi } = groupInfo(o, m.pos);
  const next = [...o];
  for (let j = lo; j <= hi; j++) next[j] = mod6(next[j] + m.steps);
  return next;
}

export const isFinished = (o: readonly number[]): boolean => allLocked(locksFromOrientations(o));

/** La prima mossa della partita è di un solo scatto. */
export const FIRST_MOVE_STEPS = 1;

/** `starter` forza chi inizia (nel meglio di tre: chi ha perso la partita precedente); altrimenti decide il seme. */
export function createGame(seed: number, starter?: 0 | 1): IState {
  return { o: randomStart(seed), current: starter ?? (seed % 2 === 0 ? 0 : 1), turn: 0, over: false, winner: -1, log: [] };
}

/** Mosse permesse in questo momento della partita (la prima è limitata a un solo scatto). */
export function movesFor(state: Pick<IState, 'o' | 'turn'>): IMove[] {
  const all = legalMoves(state.o);
  return state.turn === 0 ? all.filter((m) => m.steps <= FIRST_MOVE_STEPS) : all;
}

/** Massimo di scatti per il gruppo che contiene `pos` in questo momento della partita. */
export function maxStepsFor(state: Pick<IState, 'o' | 'turn'>, pos: number): number {
  const g = groupInfo(state.o, pos);
  return state.turn === 0 ? Math.min(g.max, FIRST_MOVE_STEPS) : g.max;
}

export function applyMove(state: IState, m: IMove): IState {
  if (state.over) throw new Error('Partita finita');
  const g = groupInfo(state.o, m.pos);
  if (g.anchored || m.steps < 1 || m.steps > maxStepsFor(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  const o = turnGroup(state.o, { pos: g.lo, steps: m.steps });
  const done = isFinished(o);
  const locksAfter = locksFromOrientations(o);
  const locksBefore = locksFromOrientations(state.o);
  const gluedBelow = locksAfter[g.lo] && !locksBefore[g.lo];
  const gluedAbove = g.hi < BLOCKS - 1 && locksAfter[g.hi + 1] && !locksBefore[g.hi + 1];
  return {
    o,
    current: done ? state.current : state.current === 0 ? 1 : 0,
    turn: state.turn + 1,
    over: done,
    winner: done ? state.current : -1,
    log: [...state.log, { player: state.current, move: { pos: g.lo, steps: m.steps }, gluedBelow, gluedAbove }],
  };
}

// ───────────────────────────── Solutore ─────────────────────────────

const memo = new Map<number, boolean>();
const keyOf = (o: readonly number[]): number => o.reduce((a, x) => a * 6 + x, 0);

/** Chi deve muovere vince con gioco perfetto? */
export function mustWin(o: readonly number[]): boolean {
  if (isFinished(o)) return false; // l'avversario ha chiuso
  const k = keyOf(o);
  const m = memo.get(k);
  if (m !== undefined) return m;
  let w = false;
  for (const mv of legalMoves(o)) {
    if (!mustWin(turnGroup(o, mv))) {
      w = true;
      break;
    }
  }
  memo.set(k, w);
  return w;
}

/** Mosse che mantengono (o conquistano) la vittoria teorica. */
export function winningMoves(o: readonly number[]): IMove[] {
  return legalMoves(o).filter((m) => {
    const n = turnGroup(o, m);
    return isFinished(n) || !mustWin(n);
  });
}

// Ricerca a profondità limitata: «chi muove può forzare la vittoria entro `depth` mosse?»
function forced(o: readonly number[], depth: number): boolean {
  if (isFinished(o) || depth <= 0) return false;
  for (const m of legalMoves(o)) {
    const n = turnGroup(o, m);
    if (isFinished(n) || forcedLoss(n, depth - 1)) return true;
  }
  return false;
}
function forcedLoss(o: readonly number[], depth: number): boolean {
  if (isFinished(o)) return true;
  if (depth <= 0) return false;
  const mv = legalMoves(o);
  return mv.length > 0 && mv.every((m) => forced(turnGroup(o, m), depth - 1));
}

// ───────────────────────────── Bot ─────────────────────────────

/** 0 = Facile (1 mossa avanti) · 1 = Medio (3) · 2 = Difficile (5) · 3 = Maestro (perfetto). */
export const BOT_DEPTH = [1, 3, 5, 99] as const;
export const BOT_NAMES = ['Facile', 'Medio', 'Difficile', 'Maestro'] as const;

/** Mossa del bot rispettando le regole del momento (prima mossa di un solo scatto). */
export function botMoveFor(state: Pick<IState, 'o' | 'turn'>, level: number, rand: () => number): IMove {
  return botMove(state.o, level, rand, movesFor(state));
}

export function botMove(o: readonly number[], level: number, rand: () => number, allowed?: IMove[]): IMove {
  const moves = allowed ?? legalMoves(o);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const depth = BOT_DEPTH[Math.min(level, BOT_DEPTH.length - 1)];
  const finishing = moves.filter((m) => isFinished(turnGroup(o, m)));
  if (finishing.length) return pick(finishing);
  if (depth >= 99) {
    const w = moves.filter((m) => {
      const n = turnGroup(o, m);
      return isFinished(n) || !mustWin(n);
    });
    return pick(w.length ? w : moves);
  }
  const winning = depth > 1 ? moves.filter((m) => forcedLoss(turnGroup(o, m), depth - 1)) : [];
  if (winning.length) return pick(winning);
  const safe = depth > 1 ? moves.filter((m) => !forced(turnGroup(o, m), depth - 1)) : moves;
  return pick(safe.length ? safe : moves);
}

// ───────────────────────────── Partenza ─────────────────────────────

/**
 * Totem casuale con le regole di costruzione (le stesse del setup manuale con i dadi): ogni direzione da 0 a 5 a caso;
 * si rifà se la base guarda il fuoco o se ci sono meno di 4 collegamenti aperti (più di due blocchi già incollati).
 */
export function randomStart(seed: number): number[] {
  const rng = createRng(seed >>> 0);
  for (let i = 0; i < 1000; i++) {
    const o = Array.from({ length: BLOCKS }, () => rng.int(6));
    if (isValidStart(o)) return o;
  }
  return [3, 1, 4, 4, 2, 5];
}

/** Regole di costruzione: base non rivolta al fuoco e almeno 4 collegamenti aperti su 6. */
export function isValidStart(o: readonly number[]): boolean {
  return o[0] !== 0 && locksFromOrientations(o).filter((x) => !x).length >= 4;
}

// ───────────────────────────── Partenza equilibrata (non più usata dall'app) ─────────────────────────────

/**
 * Partenza casuale ma «giusta»: almeno 4 collegamenti aperti e base non incollata al fuoco; una volta su due la posizione è
 * persa per chi muove (con gioco perfetto), l'altra vinta ma con poche mosse vincenti (si può sbagliare).
 */
export function balancedStart(seed: number): number[] {
  const rng = createRng(seed >>> 0);
  const wantLoss = rng.int(2) === 0;
  for (let i = 0; i < 4000; i++) {
    const o = Array.from({ length: BLOCKS }, () => rng.int(6));
    if (locksFromOrientations(o).filter((x) => !x).length < 4 || o[0] === 0) continue;
    const win = mustWin(o);
    if (wantLoss ? !win : win && winningMoves(o).length <= 2) return o;
  }
  return [3, 1, 4, 4, 2, 5];
}
