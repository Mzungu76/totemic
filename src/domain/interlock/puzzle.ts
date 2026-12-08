/**
 * Makoka del giorno: un totem a metà partita in cui TOCCA A TE e hai una vittoria forzata. Ogni giorno (data UTC) è lo stesso
 * per tutti: il totem esce da un generatore con seme e il solutore esatto garantisce che la soluzione ci sia, che la prima
 * mossa vincente sia una sola e che servano esattamente `moves` mosse con il gioco migliore. La difficoltà segue il giorno
 * della settimana: lunedì facile, domenica la più lunga. Dal 9 dicembre 2026 negli enigmi si vola (regola ufficiale del Volo, per
 * entrambi): i giorni prima restano identici.
 */
import { createRng } from '../model/rng';
import { botMove, createGameFrom, groupInfo, isFinished, legalMoves, solve, turnGroup, winningMoves, type IMove, type IState } from './model';
import { applySleepMove, sleepMoves, sleepSolve, withSleep, withVolo } from './sleep';

/** Effetti a disposizione di chi risolve un enigma con effetti (l'avversario non ne ha). */
export interface PuzzleFx {
  sleep?: boolean;
  rage?: boolean;
  fear?: boolean;
}

export interface Puzzle {
  /** Numero progressivo (1 = 25 novembre 2026). */
  id: number;
  dateKey: string;
  /** Orientazioni dei blocchi dalla base alla cima. */
  o: number[];
  blocks: number;
  /** Mosse necessarie a chi gioca bene (le tue). */
  moves: number;
  /** Livello da 1 a 7 (giorno della settimana, lunedì = 1). */
  level: number;
  /**
   * Enigma con effetti (dal 2 dicembre 2026, tre giorni a settimana): gli effetti che hai. Con le sole rotazioni non si vince in `moves`
   * mosse; con gli effetti sì, e la prima mossa giusta è una sola. Si deve vincere entro `moves` mosse: oltre, l'enigma non è risolto.
   */
  fx?: PuzzleFx;
  /** Enigma con il Volo (dal 9 dicembre 2026): aquila e gufo, se non sono allineati, possono scendere (anche quelli del Maestro). */
  volo?: boolean;
  /** Con il Volo: l'animale in ogni posto (come a metà partita, gli uccelli possono essere già scesi). */
  perm?: number[];
}

const DAY_MS = 86_400_000;
const LAUNCH_DAY = Date.UTC(2026, 10, 25) / DAY_MS;

/** [altezza, mosse per vincere] per giorno della settimana UTC (0 = domenica). */
const PLAN: [number, number][] = [
  [6, 9], // domenica
  [4, 3], // lunedì
  [4, 5],
  [5, 4],
  [5, 6],
  [6, 5],
  [6, 7], // sabato
];

export const dateKeyOf = (d: Date = new Date()): string => d.toISOString().slice(0, 10);
const dayOf = (dateKey: string): number => Date.parse(`${dateKey}T00:00:00Z`) / DAY_MS;
export const puzzleNumber = (dateKey: string): number => Math.round(dayOf(dateKey) - LAUNCH_DAY) + 1;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Quante mosse vincenti ha chi muove (la mossa che chiude subito conta). */
export function winningFirstMoves(o: readonly number[]): number {
  return legalMoves(o).filter((m) => {
    const n = turnGroup(o, m);
    return isFinished(n) || !solve(n).win;
  }).length;
}

/** Dal 28 novembre 2026 la mossa vincente non può essere quella «ovvia»: un solo scatto che allinea in un colpo il blocco sotto e quello sopra. */
export const NO_OBVIOUS_FROM = '2026-11-28';

/** La mossa vincente allinea la testa sia con il blocco sotto sia con quello sopra (nel cerchio è la gemma mezza ciano e mezza arancione). */
export function winnerAlignsBoth(o: readonly number[]): boolean {
  return winningMoves(o).some((m) => {
    const g = groupInfo(o, m.pos);
    return m.steps === g.below && m.steps === g.above;
  });
}

/** Dal 2 dicembre 2026 martedì, giovedì, venerdì e sabato l'enigma si risolve con gli effetti (i giorni prima restano com'erano). */
export const FX_FROM = '2026-12-02';
/** Giorno della settimana UTC → [altezza, effetti] degli enigmi con effetti. */
const FX_PLAN: Partial<Record<number, [number, PuzzleFx]>> = {
  2: [4, { sleep: true }], // martedì: Sonno
  4: [4, { rage: true }], // giovedì: Rabbia
  5: [4, { rage: true }], // venerdì: Rabbia
  6: [4, { sleep: true, rage: true }], // sabato: due effetti
};

/** Le Magie dell'enigma di un giorno, senza calcolarlo (per il calendario). */
export function fxOfDay(dateKey: string): PuzzleFx | null {
  const plan = FX_PLAN[new Date(`${dateKey}T00:00:00Z`).getUTCDay()];
  return plan && dateKey >= FX_FROM ? plan[1] : null;
}

/**
 * Dal 9 dicembre 2026 gli enigmi si giocano con il Volo. Con il Volo il solutore a 6 teste è troppo lento per un telefono: si resta a 4–5.
 * (Era l'8 dicembre, ma quel giorno molti telefoni avevano ancora la versione di prima, con l'enigma senza Volo: l'8 resta quello.)
 */
export const VOLO_FROM = '2026-12-09';

/** Lo stato di partenza di un enigma: tocca a te; con gli effetti li hai solo tu; con il Volo volano gli uccelli di entrambi. */
export function puzzleGame(p: Pick<Puzzle, 'o' | 'fx' | 'volo' | 'perm'>): IState {
  const g = { ...createGameFrom(p.o, 0), turn: 1 };
  if (!p.fx && !p.volo) return g;
  const fx = p.fx ?? {};
  const s0 = withSleep(g, false, !!fx.rage, !!fx.fear, false);
  const s1 = p.volo ? withVolo(s0) : s0;
  const s = p.perm ? { ...s1, sleep: { ...s1.sleep!, perm: [...p.perm] } } : s1;
  const sl = s.sleep!;
  return {
    ...s,
    sleep: { ...sl, used: [!fx.sleep, true], ...(fx.rage ? { rageUsed: [false, true] as [boolean, boolean] } : {}), ...(fx.fear ? { fearUsed: [false, true] as [boolean, boolean] } : {}) },
  };
}

/**
 * Animali al loro posto a metà partita con il Volo: gli altri nell'ordine di partenza, aquila e gufo in due posti a caso (possono essere
 * già scesi). Si usa solo un valore di `rng`.
 */
function birdsPerm(n: number, rng: { int: (k: number) => number }): number[] {
  const pairs: [number, number][] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) pairs.push([a, b]);
  const [eagle, owl] = pairs[rng.int(pairs.length)];
  let k = 0;
  return Array.from({ length: n }, (_, i) => (i === eagle ? n - 1 : i === owl ? n - 2 : k++));
}
/** Nella linea di gioco perfetta qualcuno vola? (Un enigma con il Volo deve averne bisogno.) */
const usesVolo = (line: IMove[]): boolean => line.some((m) => m.steps === -4);

/** Esito della mossa `m` per chi la gioca: vince? in quanti mezzi turni (vittoria più rapida o resistenza più lunga)? */
function fxValue(s: IState, m: IMove): { win: boolean; plies: number } {
  const nx = applySleepMove(s, m);
  if (nx.over) return { win: nx.winner === s.current, plies: 1 };
  const r = sleepSolve(nx);
  if (nx.current === s.current) return { win: r.win, plies: r.plies + 2 }; // l'avversario ha saltato il turno
  return { win: !r.win, plies: r.plies + 1 };
}
/** Mezzi turni per vincere dopo la mossa `m` (Infinity se non vince), dal punto di vista di chi la gioca. */
const fxWinPlies = (s: IState, m: IMove): number => {
  const v = fxValue(s, m);
  return v.win ? v.plies : Infinity;
};

/**
 * Enigma con effetti per quel giorno, se ce n'è uno: 2 o 3 mosse (con il Volo fino a 4, e qualcuno vola nella linea perfetta); con le sole
 * rotazioni non si vince così presto.
 */
function fxPuzzle(dateKey: string, day: number): Puzzle | null {
  const plan = FX_PLAN[day];
  if (!plan || dateKey < FX_FROM) return null;
  const [blocks, fx] = plan;
  const volo = dateKey >= VOLO_FROM;
  const rng = createRng(hash(`makoka-fx-${dateKey}`));
  for (let i = 0; i < 20_000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    const perm = volo ? birdsPerm(blocks, rng) : undefined;
    if (isFinished(o) || o[0] === 0) continue;
    const s = puzzleGame({ o, fx, volo, perm });
    const v = sleepSolve(s);
    if (!v.win) continue;
    const moves = (v.plies + 1) / 2;
    if (moves < 2 || moves > (volo ? 4 : 3)) continue; // con il Volo fino a 4 mosse: con 3 gli enigmi possibili sono pochi e si ripeterebbero
    const cl = volo ? sleepSolve(puzzleGame({ o, volo, perm })) : solve(o);
    if (cl.win && (cl.plies + 1) / 2 <= moves) continue; // senza effetti si vincerebbe altrettanto presto
    if (sleepMoves(s).filter((m) => fxWinPlies(s, m) <= v.plies).length !== 1) continue;
    const p: Puzzle = { id: puzzleNumber(dateKey), dateKey, o, blocks, moves, level: day === 0 ? 7 : day, fx, ...(volo ? { volo, perm } : {}) };
    // la soluzione deve usare davvero un effetto (non basta la minaccia) e, con il Volo, qualcuno deve volare
    const line = fxPuzzleSolution(p);
    if (!line.some((m, k) => k % 2 === 0 && m.steps <= 0 && m.steps !== -4)) continue;
    if (volo && !usesVolo(line)) continue;
    return p;
  }
  return null;
}

/** La linea di gioco perfetta di un enigma con effetti o con il Volo: le tue mosse (la vittoria più rapida) e la difesa più lunga dell'avversario. */
export function fxPuzzleSolution(p: Pick<Puzzle, 'o' | 'fx' | 'volo' | 'perm'>): IMove[] {
  const out: IMove[] = [];
  let s = puzzleGame(p);
  for (let guard = 0; guard < 60 && !s.over; guard++) {
    // chi vince chiude il prima possibile, chi perde resiste il più a lungo possibile
    const score = (m: IMove) => {
      const v = fxValue(s, m);
      return v.win ? 1000 - v.plies : v.plies;
    };
    const m = sleepMoves(s).reduce((a, b) => (score(b) > score(a) ? b : a));
    out.push(m);
    s = applySleepMove(s, m);
  }
  return out;
}

/** [altezza, mosse per vincere] degli enigmi con il Volo senza effetti (al massimo 5 teste: vedi VOLO_FROM). */
const VOLO_PLAN: [number, number][] = [
  [5, 8], // domenica
  [4, 3], // lunedì
  [4, 5],
  [5, 4],
  [5, 6],
  [5, 5],
  [5, 7], // sabato
];

/** Enigma con il Volo senza effetti: con il gioco migliore servono `moves` mosse, la prima mossa vincente è una sola e non è quella «ovvia». */
function voloPuzzle(dateKey: string, day: number): Puzzle | null {
  const [blocks, moves] = VOLO_PLAN[day];
  const rng = createRng(hash(`makoka-volo-${dateKey}`));
  for (let i = 0; i < 20_000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    const perm = birdsPerm(blocks, rng);
    if (isFinished(o) || o[0] === 0) continue;
    const s = puzzleGame({ o, volo: true, perm });
    const v = sleepSolve(s);
    if (!v.win || (v.plies + 1) / 2 !== moves) continue;
    const wins = sleepMoves(s).filter((m) => fxValue(s, m).win);
    if (wins.length !== 1) continue;
    const w = wins[0];
    if (w.steps > 0) {
      const g = groupInfo(o, w.pos);
      if (w.steps === g.below && w.steps === g.above) continue; // la mossa «ovvia»
    }
    const p: Puzzle = { id: puzzleNumber(dateKey), dateKey, o, blocks, moves, level: day === 0 ? 7 : day, volo: true, perm };
    if (!usesVolo(fxPuzzleSolution(p))) continue;
    return p;
  }
  return null;
}

export function puzzleFor(dateKey: string): Puzzle {
  const day = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
  const fxp = fxPuzzle(dateKey, day);
  if (fxp) return fxp;
  const vp = dateKey >= VOLO_FROM ? voloPuzzle(dateKey, day) : null;
  if (vp) return vp;
  const [blocks, moves] = PLAN[day];
  const rng = createRng(hash(`makoka-${dateKey}`));
  for (let i = 0; i < 50_000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    if (isFinished(o) || o[0] === 0) continue;
    const r = solve(o);
    if (!r.win || (r.plies + 1) / 2 !== moves) continue;
    if (winningFirstMoves(o) !== 1) continue;
    if (dateKey >= NO_OBVIOUS_FROM && winnerAlignsBoth(o)) continue;
    return { id: puzzleNumber(dateKey), dateKey, o, blocks, moves, level: day === 0 ? 7 : day };
  }
  // non succede con i dati veri (ci sono centinaia di totem per ogni livello): un totem fisso che funziona sempre
  const o = [3, 1, 4, 2];
  return { id: puzzleNumber(dateKey), dateKey, o, blocks: o.length, moves: (solve(o).plies + 1) / 2, level: 1 };
}

/** Stelle: 3 = al primo tentativo e nel numero di mosse giusto; 2 = una delle due cose; 1 = risolto. */
export function starsFor(attempt: number, usedMoves: number, moves: number): 1 | 2 | 3 {
  const perfect = usedMoves <= moves;
  if (attempt === 1 && perfect) return 3;
  return attempt === 1 || perfect ? 2 : 1;
}

/**
 * La linea di gioco perfetta: le mosse di chi risolve (la più rapida tra quelle vincenti) alternate alla difesa più lunga del Maestro.
 * Il primo elemento tocca a chi risolve; l'ultimo è il Makoka.
 */
export function puzzleSolution(start: readonly number[]): IMove[] {
  const out: IMove[] = [];
  let o = [...start];
  let mine = true;
  for (let guard = 0; guard < 80 && !isFinished(o); guard++) {
    let m: IMove;
    if (mine) {
      const ranked = winningMoves(o).map((x) => ({ x, p: isFinished(turnGroup(o, x)) ? 0 : solve(turnGroup(o, x)).plies }));
      m = ranked.sort((a, b) => a.p - b.p)[0].x;
    } else {
      m = botMove(o, 3, () => 0);
    }
    out.push(m);
    o = turnGroup(o, m);
    mine = !mine;
  }
  return out;
}
