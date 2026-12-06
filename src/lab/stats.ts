/**
 * Misure di un regolamento: analisi esatta (se le posizioni non sono troppe) e partite tra bot di livelli diversi.
 * Vale anche per il regolamento ufficiale (con le Magie, una Luna sola) come riferimento: lì solo partite tra bot.
 */
import { createGameFrom, type IMove, type IState } from '../domain/interlock/model';
import { applySleepMove, botSleepMove, sleepMoves, withRounds } from '../domain/interlock/sleep';
import { isOver, labApply, labBotMove, labMoves, labStart, LAB_LEVELS, type LabMove, type LabRules, type LabState } from './engine';
import { exactStats, perfectMove, solve, type ExactStats, type Solution } from './solver';

export interface Runner<S, M> {
  start(starter: 0 | 1, seed: number): S;
  moves(s: S): M[];
  play(s: S, m: M): S;
  done(s: S): boolean;
  winner(s: S): -1 | 0 | 1;
  mover(s: S): 0 | 1;
  isShift(m: M): boolean;
  isMagic(m: M): boolean;
  bot(s: S, level: number, rand: () => number): M;
}

export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Il motore del laboratorio; con la soluzione esatta il livello 3 gioca perfetto. */
export function labRunner(rules: LabRules, n: number, sol: Solution | null): Runner<LabState, LabMove> {
  const apply = (s: LabState, m: LabMove) => labApply(rules, s, m);
  return {
    start: (starter, seed) => labStart(rules, n, starter, seed),
    moves: (s) => labMoves(rules, s),
    play: apply,
    done: isOver,
    winner: (s) => s.winner,
    mover: (s) => s.cur,
    isShift: (m) => m.k === 'shift',
    isMagic: () => false,
    bot: (s, level, rand) => (level >= 3 && sol ? perfectMove(rules, sol, s, rand, apply) : labBotMove(rules, s, level, rand)),
  };
}

const OFFICIAL_MAX_PLY = 300;
type OState = IState & { _ply?: number };
/** Il regolamento ufficiale: una Luna (Scintilla) con 3 Magie a testa; bot dell'app (Facile, Medio, Difficile: il Maestro è troppo lento per le misure). */
export function officialRunner(n: number): Runner<OState, IMove> {
  return {
    start: (starter) => withRounds(createGameFrom(new Array(n).fill(0), starter), 1),
    moves: (s) => sleepMoves(s),
    play: (s, m) => ({ ...applySleepMove(s, m), _ply: (s._ply ?? 0) + 1 }),
    done: (s) => s.over || (s._ply ?? 0) >= OFFICIAL_MAX_PLY,
    winner: (s) => (s.over ? s.winner : -1),
    mover: (s) => s.current,
    isShift: () => false,
    isMagic: (m) => m.steps <= 0,
    bot: (s, level, rand) => {
      if (level <= 0) {
        const ms = sleepMoves(s);
        return ms[Math.floor(rand() * ms.length)];
      }
      return botSleepMove(s, level - 1, rand);
    },
  };
}

export interface GameRec {
  /** 0 = ha vinto il bot A, 1 = il bot B, −1 = patta (troppe mosse). */
  result: -1 | 0 | 1;
  /** ha vinto chi ha iniziato? */
  firstWon: boolean;
  len: number;
  branchSum: number;
  shifts: number;
  magics: number;
}

/** Una partita tra il bot A (livello `a`) e il bot B (livello `b`); `aStarts` = A muove per primo. */
export function playGame<S, M>(r: Runner<S, M>, a: number, b: number, aStarts: boolean, seed: number): GameRec {
  const rand = mulberry(seed);
  let s = r.start(aStarts ? 0 : 1, seed);
  let len = 0;
  let branchSum = 0;
  let shifts = 0;
  let magics = 0;
  while (!r.done(s)) {
    const ms = r.moves(s);
    branchSum += ms.length;
    const m = r.bot(s, r.mover(s) === 0 ? a : b, rand);
    if (r.isShift(m)) shifts++;
    if (r.isMagic(m)) magics++;
    s = r.play(s, m);
    len++;
  }
  const w = r.winner(s);
  return { result: w === -1 ? -1 : w === 0 ? 0 : 1, firstWon: w !== -1 && w === (aStarts ? 0 : 1), len, branchSum, shifts, magics };
}

export interface PairStats {
  a: number;
  b: number;
  games: number;
  /** quota di vittorie del bot A (il più forte), delle patte, di chi inizia. */
  aWin: number;
  draws: number;
  firstWin: number;
  avgLen: number;
  avgBranch: number;
  shiftShare: number;
  magicShare: number;
}

export function playPair<S, M>(r: Runner<S, M>, a: number, b: number, games: number, seed0: number, tick?: () => void): PairStats {
  let aw = 0;
  let dr = 0;
  let fw = 0;
  let len = 0;
  let br = 0;
  let sh = 0;
  let mg = 0;
  for (let g = 0; g < games; g++) {
    const rec = playGame(r, a, b, g % 2 === 0, seed0 + g * 7919);
    if (rec.result === 0) aw++;
    if (rec.result === -1) dr++;
    if (rec.firstWon) fw++;
    len += rec.len;
    br += rec.branchSum;
    sh += rec.shifts;
    mg += rec.magics;
    tick?.();
  }
  return { a, b, games, aWin: aw / games, draws: dr / games, firstWin: fw / games, avgLen: len / games, avgBranch: len ? br / len : 0, shiftShare: len ? sh / len : 0, magicShare: len ? mg / len : 0 };
}

export interface Measure {
  rulesId: string;
  rulesName: string;
  rules: LabRules;
  n: number;
  at: number;
  games: number;
  exact: ExactStats | null;
  /** Medio contro Medio: partite «normali». */
  mirror: PairStats;
  /** Gradini di bravura: A più forte di B. */
  ladder: PairStats[];
  /** Il livello 3 ha giocato con la tavola esatta? */
  perfect: boolean;
}

export const PAIRS: [number, number][] = [
  [1, 0],
  [2, 1],
  [3, 2],
];

export const levelName = (rules: LabRules, l: number, perfect: boolean): string => (rules.kind === 'official' ? ['Casuale', 'Facile', 'Medio', 'Difficile'][l] : l === 3 && !perfect ? 'Medio+' : LAB_LEVELS[l]);

/** Misura completa. `progress` riceve fase e frazione. */
export function measure(rules: LabRules, n: number, games: number, progress?: (phase: string, f: number) => void, solCache?: Map<string, Solution | null>): Measure {
  let sol: Solution | null = null;
  let exact: ExactStats | null = null;
  if (rules.kind === 'lab') {
    progress?.('Analisi esatta', 0);
    const key = solKey(rules, n);
    if (solCache?.has(key)) sol = solCache.get(key)!;
    else {
      sol = solve(rules, n, labStart(rules, n, 0), (f) => progress?.('Analisi esatta', f));
      solCache?.set(key, sol);
    }
    if (sol) exact = exactStats(rules, sol);
  }
  const r: Runner<unknown, unknown> = (rules.kind === 'lab' ? labRunner(rules, n, sol) : officialRunner(n)) as Runner<unknown, unknown>;
  const total = games * (1 + PAIRS.length);
  let done = 0;
  const tick = () => progress?.('Partite tra bot', ++done / total);
  const mirror = playPair(r, 2, 2, games, 1000, tick);
  const ladder = PAIRS.map(([a, b], i) => playPair(r, a, b, games, 5000 + i * 100_000, tick));
  return { rulesId: rules.id, rulesName: rules.name, rules, n, at: Date.now(), games, exact, mirror, ladder, perfect: !!sol };
}

/** Chiave della soluzione esatta: dipende solo dalle regole di gioco, non dal nome. */
export const solKey = (r: LabRules, n: number): string => `${n}:${r.opening ? 1 : 0}:${r.shift}:${r.shiftBreaks ? 1 : 0}:${r.shift === 'none' ? 0 : r.shiftLimit}:${r.shiftSleep && r.shift !== 'none' ? 1 : 0}:${r.shift === 'none' ? 'free' : (r.eagle ?? 'free')}`;
