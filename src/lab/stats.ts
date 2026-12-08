/**
 * Misure di un regolamento: analisi esatta (se le posizioni non sono troppe) e partite tra bot di livelli diversi.
 * Vale anche per il regolamento ufficiale (con le Magie, una Luna sola) come riferimento: lì solo partite tra bot.
 */
import { createGameFrom, type IMove, type IState } from '../domain/interlock/model';
import { applySleepMove, botSleepMove, roundStarter, sleepMoves, withRounds } from '../domain/interlock/sleep';
import { isMagicMove, isOver, labApply, labBotMove, labMoves, labSearchMove, labStart, LAB_LEVELS, type LabMove, type LabRules, type LabState } from './engine';
import { codeOf, indexOf, exactStats, perfectMove, solve, type ExactStats, type Solution } from './solver';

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
  /** Valore teorico della posizione per il giocatore 0 (1 vince, −1 perde, 0 patta), se c'è l'analisi esatta. */
  value?(s: S): number | null;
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
    isMagic: isMagicMove,
    bot: (s, level, rand) => (level >= 3 && sol ? perfectMove(rules, sol, s, rand, apply) : labBotMove(rules, s, level, rand)),
    ...(sol
      ? {
          value: (s: LabState) => {
            if (s.winner !== -1) return s.winner === 0 ? 1 : -1;
            if (s.draw) return 0;
            const u = indexOf(sol, codeOf(s, sol.lay));
            return u < 0 ? null : sol.value[u] * (s.cur === 0 ? 1 : -1);
          },
        }
      : {}),
  };
}

const OFFICIAL_MAX_PLY = 300;
type OState = IState & { _ply?: number };
/** Il regolamento ufficiale fino al 07/12/2026 (senza Volo): una Luna (Scintilla) con 3 Magie a testa; bot dell'app (Facile, Medio, Difficile: il Maestro è troppo lento per le misure). Il Volo si misura con le regole del laboratorio («magie-uccelli-sonno»). */
export function officialRunner(n: number): Runner<OState, IMove> {
  return {
    start: (starter) => withRounds(createGameFrom(new Array(n).fill(0), starter), 1, undefined, false),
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
  /** Con l'analisi esatta: quante volte è cambiato il risultato teorico (chi vince col gioco perfetto). */
  flips: number;
  /** Mossa (da 1) dopo cui il risultato teorico non è più cambiato. */
  settled: number;
  /** Errori (mosse che peggiorano il risultato teorico di chi muove) e posizioni vinte affrontate, per A e per B. */
  errA: number;
  errB: number;
  winA: number;
  winB: number;
  lostWinA: number;
  lostWinB: number;
  movesA: number;
  movesB: number;
}

/** Una partita tra il bot A (livello `a`) e il bot B (livello `b`); `aStarts` = A muove per primo. */
export function playGame<S, M>(r: Runner<S, M>, a: number, b: number, aStarts: boolean, seed: number): GameRec {
  const rand = mulberry(seed);
  let s = r.start(aStarts ? 0 : 1, seed);
  let len = 0;
  let branchSum = 0;
  let shifts = 0;
  let magics = 0;
  let flips = 0;
  let settled = 0;
  const err = [0, 0];
  const win = [0, 0];
  const lostWin = [0, 0];
  const moves = [0, 0];
  let v = r.value?.(s) ?? null;
  while (!r.done(s)) {
    const ms = r.moves(s);
    branchSum += ms.length;
    const me = r.mover(s);
    const m = r.bot(s, me === 0 ? a : b, rand);
    if (r.isShift(m)) shifts++;
    if (r.isMagic(m)) magics++;
    s = r.play(s, m);
    len++;
    moves[me]++;
    const v2 = r.value?.(s) ?? null;
    if (v !== null && v2 !== null) {
      // valori per chi ha mosso
      const sign = me === 0 ? 1 : -1;
      const before = v * sign;
      const after = v2 * sign;
      if (after < before) err[me]++;
      if (before === 1) {
        win[me]++;
        if (after < 1) lostWin[me]++;
      }
      if (v2 !== v) {
        flips++;
        settled = len;
      }
    }
    v = v2;
  }
  const w = r.winner(s);
  return { result: w === -1 ? -1 : w === 0 ? 0 : 1, firstWon: w !== -1 && w === (aStarts ? 0 : 1), len, branchSum, shifts, magics, flips, settled, errA: err[0], errB: err[1], winA: win[0], winB: win[1], lostWinA: lostWin[0], lostWinB: lostWin[1], movesA: moves[0], movesB: moves[1] };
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
  /** Durata: 10° percentile, mediana, 90° percentile (mosse). */
  lenP10?: number;
  lenMed?: number;
  lenP90?: number;
  /** Con l'analisi esatta: cambi del risultato teorico per partita; quota della partita dopo cui il risultato non cambia più. */
  flips?: number;
  settledAt?: number;
  /** Errori per mossa di A e di B; quota di posizioni vinte che A e B lasciano scappare. */
  errA?: number;
  errB?: number;
  blowA?: number;
  blowB?: number;
}

const quant = (xs: number[], q: number): number => {
  const s = [...xs].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0;
};

export function playPair<S, M>(r: Runner<S, M>, a: number, b: number, games: number, seed0: number, tick?: () => void): PairStats {
  let aw = 0;
  let dr = 0;
  let fw = 0;
  let len = 0;
  let br = 0;
  let sh = 0;
  let mg = 0;
  const lens: number[] = [];
  let fl = 0;
  let st = 0;
  const e = { errA: 0, errB: 0, winA: 0, winB: 0, lostWinA: 0, lostWinB: 0, movesA: 0, movesB: 0 };
  for (let g = 0; g < games; g++) {
    const rec = playGame(r, a, b, g % 2 === 0, seed0 + g * 7919);
    lens.push(rec.len);
    fl += rec.flips;
    st += rec.len ? rec.settled / rec.len : 0;
    for (const k of Object.keys(e) as (keyof typeof e)[]) e[k] += rec[k];
    if (rec.result === 0) aw++;
    if (rec.result === -1) dr++;
    if (rec.firstWon) fw++;
    len += rec.len;
    br += rec.branchSum;
    sh += rec.shifts;
    mg += rec.magics;
    tick?.();
  }
  const exact = !!r.value;
  return {
    a,
    b,
    games,
    aWin: aw / games,
    draws: dr / games,
    firstWin: fw / games,
    avgLen: len / games,
    avgBranch: len ? br / len : 0,
    shiftShare: len ? sh / len : 0,
    magicShare: len ? mg / len : 0,
    lenP10: quant(lens, 0.1),
    lenMed: quant(lens, 0.5),
    lenP90: quant(lens, 0.9),
    ...(exact
      ? {
          flips: fl / games,
          settledAt: st / games,
          errA: e.movesA ? e.errA / e.movesA : 0,
          errB: e.movesB ? e.errB / e.movesB : 0,
          blowA: e.winA ? e.lostWinA / e.winA : 0,
          blowB: e.winB ? e.lostWinB / e.winB : 0,
        }
      : {}),
  };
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
  /** Errori per livello (0..3) su tutte le partite: per mossa, e quota di posizioni vinte lasciate scappare. */
  levelErr?: { err: number; blow: number }[];
  /** Incontri interi a Tre Lune tra due bot forti: per il confronto con gli altri giochi (misure fatte da questa versione in poi). */
  match?: MatchStats;
}

/**
 * Incontri interi (al meglio delle Tre Lune: vince chi ne prende 2) tra due bot forti, come si misurano gli altri giochi (Allis 1994):
 * mosse possibili a turno e durata contate nelle partite di buoni giocatori, sulla partita completa.
 */
export interface MatchStats {
  games: number;
  /** Nome del bot che ha giocato entrambe le parti. */
  bot: string;
  /** Lune giocate in media per incontro. */
  lune: number;
  /** Mezze mosse in media per incontro (tutte le Lune). */
  plies: number;
  /** Mosse possibili in media a turno. */
  branch: number;
  /** Quota di incontri finiti senza vincitore (troppe Lune patte). */
  draws: number;
  /** Incertezza dell'albero (errore standard del log10, dalla varietà degli incontri): il valore vero sta quasi sempre entro ±2 volte. */
  treeErr?: number;
}

/** Incontri per misura e tempo a mossa del bot (Sciamano: ricerca sempre più profonda finché c'è tempo). */
// Gli incontri sono molto diversi tra loro (2 o 3 Lune, Lune corte o lunghe): un incontro
// può valere 10^60 e il successivo 10^110. Con 10 incontri la media ballava di circa ±10 potenze di 10, con 30 di circa ±6 (il margine
// mostrato); per ±3 ne servirebbero più di 100, troppo lento per il telefono.
// Il tempo a mossa conta poco (10, 40 o 200 ms danno lo stesso albero, entro il rumore).
export const MATCH_GAMES = 30;
export const MATCH_MS = 20;
const MAX_LUNE = 5;
const OFFICIAL_MATCH_PLY = 1500;

export interface OneMatch {
  lune: number;
  plies: number;
  branchSum: number;
  won: boolean;
}

/** Un incontro sul motore del laboratorio: ogni Luna riparte dal Fuoco con le Magie piene; la Luna dopo la inizia chi ha perso. */
export function labMatch(rules: LabRules, n: number, seed: number, budgetMs: number): OneMatch {
  const rand = mulberry(seed);
  let starter: 0 | 1 = seed % 2 === 0 ? 0 : 1;
  const pts = [0, 0];
  let lune = 0;
  let plies = 0;
  let branchSum = 0;
  while (pts[0] < 2 && pts[1] < 2 && lune < MAX_LUNE) {
    let s = labStart(rules, n, starter, seed + lune * 7919);
    lune++;
    while (!isOver(s)) {
      const ms = labMoves(rules, s);
      branchSum += ms.length;
      s = labApply(rules, s, ms.length === 1 ? ms[0] : labSearchMove(rules, s, budgetMs, rand));
      plies++;
    }
    if (s.winner === -1) {
      starter = starter === 0 ? 1 : 0;
      continue;
    }
    pts[s.winner]++;
    starter = roundStarter(s.winner);
  }
  return { lune, plies, branchSum, won: pts[0] >= 2 || pts[1] >= 2 };
}

/** Un incontro col regolamento dell'app fino al 07/12/2026 (Tre Lune, Magie per tutto l'incontro, senza Volo), bot Difficile. */
export function officialMatch(n: number, seed: number): OneMatch {
  const rand = mulberry(seed);
  let s: IState = withRounds(createGameFrom(new Array(n).fill(0), seed % 2 === 0 ? 0 : 1), undefined, undefined, false);
  let plies = 0;
  let branchSum = 0;
  while (!s.over && plies < OFFICIAL_MATCH_PLY) {
    branchSum += sleepMoves(s).length;
    s = applySleepMove(s, botSleepMove(s, 2, rand));
    plies++;
  }
  return { lune: s.sleep?.rounds?.lap ?? 1, plies, branchSum, won: s.over };
}

/** Tempo massimo per gli incontri di una misura: con versioni che finiscono spesso patta (200 mosse a Luna) ci si ferma prima. */
export const MATCH_MAX_MS = 60_000;

export function measureMatch(rules: LabRules, n: number, want = MATCH_GAMES, budgetMs = MATCH_MS, tick?: () => void, maxMs = MATCH_MAX_MS): MatchStats {
  const until = performance.now() + maxMs;
  let games = 0;
  let lune = 0;
  let plies = 0;
  let branchSum = 0;
  let draws = 0;
  const logs: number[] = [];
  for (let g = 0; g < want && (g < 3 || performance.now() < until); g++) {
    games++;
    const seed = 90_000 + g * 7919;
    const r = rules.kind === 'official' ? officialMatch(n, seed) : labMatch(rules, n, seed, budgetMs);
    lune += r.lune;
    plies += r.plies;
    branchSum += r.branchSum;
    if (!r.won) draws++;
    logs.push(r.plies ? r.plies * Math.log10(r.branchSum / r.plies) : 0);
    tick?.();
  }
  return { games, bot: rules.kind === 'official' ? 'Difficile' : 'Sciamano', lune: lune / games, plies: plies / games, branch: plies ? branchSum / plies : 0, draws: draws / games, treeErr: stdErr(logs) };
}

function stdErr(xs: number[]): number {
  if (xs.length < 2) return 0;
  const mean = xs.reduce((a, x) => a + x, 0) / xs.length;
  const v = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (xs.length - 1);
  return Math.sqrt(v / xs.length);
}

/** Elo di differenza che corrisponde a un punteggio p (vittoria 1, patta ½), limitato a ±800 (risultati quasi tutti uguali). */
export function eloGap(score: number): number {
  const p = Math.min(0.99, Math.max(0.01, score));
  return Math.round(400 * Math.log10(p / (1 - p)));
}
/** Scala di bravura in Elo: Casuale = 0 e poi un gradino dopo l'altro (A batte B). */
export const eloLadder = (m: Pick<Measure, 'ladder'>): number[] => {
  const out = [0];
  for (const p of m.ladder) out.push(out[out.length - 1] + eloGap(p.aWin + p.draws / 2));
  return out;
};

export const PAIRS: [number, number][] = [
  [1, 0],
  [2, 1],
  [3, 2],
];

export const levelName = (rules: LabRules, l: number, perfect: boolean): string => (rules.kind === 'official' ? ['Casuale', 'Facile', 'Medio', 'Difficile'][l] : l === 3 && !perfect ? 'Medio+' : LAB_LEVELS[l]);

/** Misura completa. `progress` riceve fase e frazione. */
export interface MeasureOpts {
  /** Soluzioni esatte già calcolate (per `solKey`). */
  solCache?: Map<string, Solution | null>;
  /** Incontri a Tre Lune da giocare. */
  matchGames?: number;
  /** Limiti dell'analisi esatta (su un PC si può andare più in là che sul telefono). */
  limits?: { states: number; edges: number };
}

export function measure(rules: LabRules, n: number, games: number, progress?: (phase: string, f: number) => void, opts: MeasureOpts = {}): Measure {
  const { solCache, matchGames = MATCH_GAMES, limits } = opts;
  let sol: Solution | null = null;
  let exact: ExactStats | null = null;
  if (rules.kind === 'lab') {
    progress?.('Analisi esatta', 0);
    const key = solKey(rules, n);
    if (solCache?.has(key)) sol = solCache.get(key)!;
    else {
      sol = solve(rules, n, labStart(rules, n, 0), (f) => progress?.('Analisi esatta', f), limits?.states, limits?.edges);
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
  let played = 0;
  const match = matchGames > 0 ? measureMatch(rules, n, matchGames, MATCH_MS, () => progress?.('Incontri a Tre Lune', ++played / matchGames)) : undefined;
  // errori per livello: Medio dalle partite Medio–Medio, gli altri dai gradini (A = il più forte, B = il più debole)
  const levelErr = sol
    ? [0, 1, 2, 3].map((l) => {
        const src: { err: number; blow: number }[] = [];
        if (l === 2) src.push({ err: (mirror.errA! + mirror.errB!) / 2, blow: (mirror.blowA! + mirror.blowB!) / 2 });
        for (const p of ladder) {
          if (p.a === l) src.push({ err: p.errA!, blow: p.blowA! });
          if (p.b === l) src.push({ err: p.errB!, blow: p.blowB! });
        }
        return { err: src.reduce((x, y) => x + y.err, 0) / src.length, blow: src.reduce((x, y) => x + y.blow, 0) / src.length };
      })
    : undefined;
  return { rulesId: rules.id, rulesName: rules.name, rules, n, at: Date.now(), games, exact, mirror, ladder, perfect: !!sol, ...(levelErr ? { levelErr } : {}), ...(match ? { match } : {}) };
}

/** Chiave della soluzione esatta: dipende solo dalle regole di gioco, non dal nome. */
/**
 * Posizioni contate a parte (analisi esatta su un computer, con più memoria di quella che l'app si concede), per le versioni del laboratorio
 * che sul telefono non ci stanno. Chiave: `solKey`. Un numero negativo vuol dire «più di» (il conto si è fermato lì: troppe anche per il
 * computer).
 */
export const KNOWN_STATES: Record<string, number> = {
  // 4 teste
  '4:1:none:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:a': 211_811, // Ufficiale nel laboratorio
  '4:1:none:1:0:0:free:3:replyboth:5:5:0:0:0:0:none:0:a': 211_970, // Magie insieme
  '4:1:none:1:0:0:free:3:replyboth:3:5:0:0:0:0:none:0:a': 211_383, // Magie insieme · apertura 3
  '4:1:none:1:0:0:free:3:replysleep:3:5:0:0:0:0:none:0:a': 157_893, // … · solo Sonno
  '4:1:any:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:a': 211_918, // Ufficiale + sposta ovunque
  '4:1:any:1:2:0:free:3:oneboth:5:5:0:0:0:0:none:0:a': 1_901_571, // … (2 per Luna)
  '4:1:any:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:1:a': 211_811, // Ufficiale + incastro
  '4:1:down:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:b': 2_323_958, // Ufficiale + uccelli in giù
  '4:1:down:0:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:b': 2_323_787, // … · non rompe
  '4:1:down:1:0:0:free:0::5:5:0:0:0:0:none:0:b': 14_916, // Uccelli in giù (senza Magie)
  '4:1:down:1:0:0:free:1:oneboth:5:5:0:0:0:0:none:0:b': 565_497, // Uccelli in giù + 1 Magia
  '4:1:down:1:0:0:free:2:oneboth:5:5:0:0:0:0:none:0:b': 1_742_551, // Uccelli in giù + 2 Magie
  '4:1:up:1:0:0:free:3:oneboth:5:5:0:0:0:0:both:0:a': 1_048_093, // Ufficiale + sposta in su · ferma un giro
  '4:1:any:1:2:1:top:0::5:5:0:0:0:0:none:0:a': 149_195, // Ovunque e dorme · aquila in cima
  // 5 teste
  '5:1:none:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:a': 3_210_178, // Ufficiale nel laboratorio (e l'ufficiale dell'app)
  '5:1:none:1:0:0:free:3:replyboth:5:5:0:0:0:0:none:0:a': 3_210_567, // Magie insieme
  '5:1:none:1:0:0:free:3:replyboth:3:5:0:0:0:0:none:0:a': 3_205_070, // Magie insieme · apertura 3
  '5:1:none:1:0:0:free:3:replysleep:3:5:0:0:0:0:none:0:a': 2_353_051, // … · solo Sonno
  '5:1:any:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:a': 3_210_447, // Ufficiale + sposta ovunque
  '5:1:any:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:1:a': 3_210_178, // Ufficiale + incastro
  '5:1:down:1:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:b': -16_777_216, // Ufficiale + uccelli in giù: più di 2^24 (limite delle mappe di JavaScript)
  '5:1:down:0:0:0:free:3:oneboth:5:5:0:0:0:0:none:0:b': -16_777_216, // … · non rompe
  '5:1:down:1:0:0:free:0::5:5:0:0:0:0:none:0:b': 152_376, // Uccelli in giù (senza Magie)
  '5:1:down:1:0:0:free:1:oneboth:5:5:0:0:0:0:none:0:b': 8_769_170, // Uccelli in giù + 1 Magia
  '5:1:down:1:0:0:free:2:oneboth:5:5:0:0:0:0:none:0:b': -16_777_216, // Uccelli in giù + 2 Magie: più di 2^24
  '5:1:any:1:2:1:top:0::5:5:0:0:0:0:none:0:a': 1_332_278, // Ovunque e dorme · aquila in cima
  '5:1:any:1:2:1:fixed:0::5:5:0:0:0:0:none:0:a': 740_937, // Ovunque e dorme · aquila ferma
};

export const solKey = (r: LabRules, n: number): string => `${n}:${r.opening ? 1 : 0}:${r.shift}:${r.shiftBreaks ? 1 : 0}:${r.shift === 'none' ? 0 : r.shiftLimit}:${r.shiftSleep && r.shift !== 'none' ? 1 : 0}:${r.shift === 'none' ? 'free' : (r.eagle ?? 'free')}:${r.magic ?? 0}:${(r.magic ?? 0) > 0 ? `${r.magicStack ?? 'one'}${r.magicTypes ?? 'both'}` : ''}:${r.openMax ?? 5}:${r.maxSteps ?? 5}:${r.turnExact ? 1 : 0}:${r.bothWays ? 1 : 0}:${r.fireLast ? 1 : 0}:${r.misere ? 1 : 0}:${r.shift === 'none' ? 'none' : (r.shiftRest ?? 'none')}:${r.shift !== 'none' && r.shiftAlign ? 1 : 0}:${r.shift !== 'none' && r.shiftWho === 'birds' ? 'b' : 'a'}${r.shift !== 'none' && r.shiftAsleep ? `:z${r.shiftAsleep}` : ''}${r.owlLow ? ':owlLow' : ''}${r.birdOrder ? ':birdOrder' : ''}${r.owlFly ? `:owl${r.owlFly}` : ''}`;
