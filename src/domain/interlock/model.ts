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
import { START_CLASSES } from './startClasses';
import { START_CLASSES_SLEEP } from './startClassesSleep';

/** Altezze permesse del totem (numero di blocchi). */
export const HEIGHTS = [3, 4, 5, 6] as const;
export const MAX_BLOCKS = 6;
export const MIN_BLOCKS = 3;

export interface IMove {
  /** Un blocco qualsiasi del gruppo che gira (0 = base): si normalizza al blocco più basso del gruppo. */
  pos: number;
  /** ≥ 1 = rotazione; 0 = addormenta l'animale `pos`; −1 = fa arrabbiare l'animale `pos` (variante Rabbia); −3 = Spezza (la testa `pos` e quelle incollate sopra girano di `to` scatti); −4 = Volo (l'uccello in `pos` scende in `to`); −6 = Balzo (l'animale di terra in `pos` si scambia con la testa in `to`). */
  steps: number;
  /** Paura (steps = −2): posizione in cui la testa `pos` si sposta in verticale (le altre scivolano di conseguenza). Versione torneo 2, Rabbia: il vicino. */
  to?: number;
}

/** Variante «Sonno» (docs/modalita-advanced.md): presente solo nelle partite che l'hanno scelta. */
export interface SleepState {
  /** Animale (posizione) che dorme, −1 = nessuno. */
  sleeper: number;
  /** Mosse ancora da giocare mentre dorme (si risveglia a inizio turno di chi l'ha addormentato: dura la sola mossa dell'avversario). */
  left: number;
  /** used[giocatore]: ha già usato il suo sonno (uno per giocatore, per partita). */
  used: [boolean, boolean];
  /** Animali (posizioni) già addormentati in questa partita: ciascuno si addormenta una sola volta, da chiunque. */
  slept: number[];
  /** Effetto ricevuto da ciascun animale di `slept`, nello stesso ordine: 'z' sonno, 'r' rabbia (assente = tutti sonno). */
  fx?: ('z' | 'r' | 'f' | 'c')[];
  /**
   * Variante di prova «Il Fuoco per ultimo» (solo contro i bot e in due sullo stesso telefono): la base non si può allineare al Fuoco
   * finché le altre teste non sono tutte allineate; l'unica mossa che la porta sul Fuoco è quella che fa Makoka (se non c'è altro, si può).
   */
  fireLast?: boolean;
  /**
   * Variante di prova «Rabbia» (solo contro i bot e in due sullo stesso telefono): oltre al Sonno, una volta per giocatore, al posto della mossa, si fa arrabbiare un animale
   * (mossa con `steps` −1). Se è allineato con un vicino si stacca subito di uno scatto. Durante la mossa dell'avversario non si può chiudere nessun collegamento che lo riguarda.
   * Ogni animale riceve un solo effetto (sonno o rabbia) per partita, da chiunque: `slept` elenca gli animali che ne hanno già ricevuto uno.
   */
  rage?: boolean;
  /** Animale arrabbiato (posizione), −1 o assente = nessuno. */
  angry?: number;
  /**
   * Variante «Paura» (insieme a Sonno e Rabbia): una volta per giocatore, al posto della mossa, una testa si sposta in verticale dove vuole mantenendo l'orientamento;
   * le altre scivolano. Può rompere allineamenti e crearne di nuovi. Un animale riceve un solo effetto per partita.
   */
  fear?: boolean;
  /** fearUsed[giocatore]: ha già usato la sua Paura. */
  fearUsed?: [boolean, boolean];
  /** perm[posizione] = animale (indice di partenza) che sta in quella posizione: cambia con la Paura. Senza Paura è l'identità e può mancare. */
  perm?: number[];
  /** rageUsed[giocatore]: ha già usato la sua rabbia. */
  rageUsed?: [boolean, boolean];
  /**
   * Variante da torneo: il totem parte tutto allineato al Fuoco e c'è un'APERTURA. `open[animale]` (indice di partenza) = giro già compiuto dalla testa
   * dal Fuoco, da 0 a 6 scatti: ogni testa ruota da sola in avanti e non può oltrepassare il Fuoco (si ferma lì). L'apertura dura finché almeno una
   * testa è a 0 (non è ancora stata mossa); nel frattempo non si può fare Makoka. Poi si gioca con le regole normali.
   */
  open?: number[];
  /**
   * Apertura «dal Fuoco» (dal 12/12/2026, partite senza Magie): in apertura si gira solo una testa ancora davanti al Fuoco (una volta, di
   * 1..5 scatti) e non si possono creare più di 1 collegamento fra teste già girate (2 a 6 teste). Toglie l'attesa (rigirare le teste fino a
   * 5 scatti) e le chiusure quasi tutte allineate (5-5-5-5…): game-analysis/valutazione-2026-12-11/reports/senza_magie.md.
   */
  fireOpen?: boolean;
  /**
   * «Versione torneo 2»: come la variante da torneo (effetti mai in contemporanea), con due differenze: la Rabbia colpisce la testa scelta e un vicino a scelta
   * (mossa con `steps` −1 e `to` = il vicino), e la testa spostata dalla Paura resta bloccata (vedi `frightened`).
   */
  v2?: boolean;
  /** Versione torneo 2: le due teste arrabbiate (quella scelta e il suo vicino). */
  angryAll?: number[];
  /**
   * Versione torneo 2, Paura: dopo lo spostamento la testa `pos` è bloccata e non gira per tutta la mossa dell'avversario; si sblocca quando tocca di nuovo a chi l'ha spaventata (`owner`).
   */
  frightened?: { pos: number; owner: 0 | 1 }[];
  /**
   * Variante «Tre giri» (sleep.ts, `withRounds`): la partita è al meglio di tre giri del gioco classico, ognuno dal totem allineato con
   * l'apertura a teste singole; chi completa il totem vince il giro (un punto); vince la partita chi arriva a 2. Gli effetti (Sonno, Rabbia,
   * Paura, uno ciascuno) valgono per tutta la partita. `pts` = punti, `lap` = giro in corso (1..3), `target` = punti per vincere la
   * partita (2 = Tre Lune, la modalità normale; 1 = Scintilla, un giro solo; assente = 2).
   */
  rounds?: { pts: [number, number]; lap: number; target?: number };
  /**
   * «Spezza e Sigilla» (Tre giri, al posto degli effetti; docs/analisi-indipendente/04-spezza-e-sigilla.md): dopo l'apertura un gruppo si può girare
   * anche partendo da una sua testa a metà, oppure staccandolo dal Fuoco (le teste sotto restano ferme); il giunto spezzato riceve un sigillo e in quel
   * punto non si spezza più fino alla fine del giro. `seals` = giunti sigillati (giunto i = tra la testa i−1 e la testa i; 0 = base e Fuoco).
   */
  spezza?: boolean;
  seals?: number[];
  /** Giunto appena spezzato (assente = nessuno): nella mossa subito dopo non si può richiudere, così la rottura non si annulla a vuoto. */
  hot?: number;
  /**
   * Tre giri con i gettoni (dal 03/12/2026, docs/analisi-indipendente/07-gettoni-e-spareggio.md): `tok[giocatore]` = effetti ancora in mano.
   * Ogni effetto (Sonno o Rabbia, a scelta) costa un gettone; i gettoni valgono per tutta la partita (non tornano a fine giro), tranne
   * allo spareggio (giro 3 sull'1-1): un gettone in più a testa, fino al massimo iniziale. Con i gettoni `used` e `rageUsed` non contano.
   */
  tok?: [number, number];
  /** Gettoni di ciascuno all'inizio del giro in corso (per il bot, che dosa gli effetti tra i giri). */
  tokG?: [number, number];
  /**
   * Modalità «Volo» (in prova, docs/laboratorio.md «Si spostano solo aquila e gufo»): dopo l'apertura, al posto di una mossa, l'aquila o il
   * gufo (se non allineati e se nessuno dorme) scendono dove vogliono: le teste in mezzo salgono di un posto. Mai al posto dell'altro uccello
   * (ma lo possono scavalcare). Senza limiti: gli uccelli possono solo scendere, quindi i voli finiscono da soli. `perm` dice chi sta dove;
   * a ogni Luna il totem torna com'era.
   */
  volo?: boolean;
  /**
   * Modalità «Balzo» (gioco ufficiale dal 12/12/2026; misure in game-analysis/valutazione-2026-12-08, variante «balzosalto»): dopo l'apertura, al
   * posto della mossa, un animale di terra (non aquila né gufo) sveglio e non allineato si scambia di posto con la testa subito sopra o sotto
   * (anche un uccello), mantenendo gli orientamenti. Ogni animale di terra balza una volta per Luna; poi resta bloccato: nessun Balzo lo
   * sposta più (il Volo sì). Chi balza scavalca gli animali bloccati (anche più di uno di fila) e si scambia con la prima testa libera; se
   * non c'è, in quella direzione non si balza. Come il Volo: non costa Magie e non può chiudere un collegamento della testa arrabbiata.
   */
  balzo?: boolean;
  /** Balzo: animali (indici nell'ordine di partenza) che hanno già balzato in questa Luna. */
  jumped?: number[];
  /**
   * «Variante libera» (dal 12/12/2026, partite senza Magie): Volo e Balzo anche per un animale allineato; tutti gli altri limiti restano
   * (il Volo solo verso il basso, un Balzo per animale per Luna). Le Lune finiscono sempre (nessun ciclo: verificato col calcolo esatto).
   * Misure: game-analysis/valutazione-2026-12-11/reports/senza_magie.md, «Variante sciolta».
   */
  libera?: boolean;
}

export interface IState {
  o: number[];
  current: 0 | 1;
  turn: number;
  over: boolean;
  winner: -1 | 0 | 1;
  /** Mosse giocate (per la didascalia). Con il Sonno una mossa con `steps` 0 e `sleep` = posizione è «addormenta»; `broke` = animale che dorme il cui legame con il gruppo che ruota si è spezzato; `skipped` = giocatore che non aveva mosse e ha saltato il turno dopo questa mossa. */
  log: { player: 0 | 1; move: IMove; gluedBelow: boolean; gluedAbove: boolean; sleep?: number; rage?: number; rageWith?: number; detached?: boolean; wakeWin?: boolean; fear?: { animal: number; from: number; to: number }; volo?: { animal: number; from: number; to: number }; balzo?: { animal: number; from: number; to: number; with: number }; stuck?: 0 | 1; broke?: number; skipped?: 0 | 1; timeout?: boolean; lapWin?: 0 | 1; lapPts?: [number, number]; lapRefill?: boolean; split?: number }[];
  sleep?: SleepState;
}

/** Estremi del gruppo che contiene `pos` e scatti a ciascun vicino. */
export function groupInfo(o: readonly number[], pos: number): { lo: number; hi: number; below: number; above: number; max: number; anchored: boolean } {
  const locked = locksFromOrientations(o);
  const [lo, hi] = groupBounds(locked, pos);
  const anchored = isAnchoredBounds(locked, lo);
  const below = anchored ? 0 : stepsToAlignment(o, locked, lo);
  const above = hi < o.length - 1 ? mod6(o[hi + 1] - o[hi]) : Infinity;
  return { lo, hi, below, above, max: anchored ? 0 : Math.min(below, above), anchored };
}

export function legalMoves(o: readonly number[]): IMove[] {
  const out: IMove[] = [];
  const locked = locksFromOrientations(o);
  const seen = new Set<number>();
  for (let p = 0; p < o.length; p++) {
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

/**
 * Limite di scatti della PRIMA mossa della partita, scelto perché chi inizia vinca circa metà delle partenze (gioco perfetto):
 * un solo scatto a ogni altezza (46%, 49%, 51%, 53% con 3, 4, 5 e 6 blocchi; senza limite vincerebbe l'83–86%).
 */
export const firstMoveSteps = (_blocks: number): number => 1;

/**
 * `seed` decide la partenza; `blocks` è l'altezza del totem (3–6). `starter` forza chi inizia (nel meglio di tre: chi ha perso la
 * partita precedente), altrimenti decide il seme.
 */
export function createGame(seed: number, starter?: 0 | 1, blocks: number = MAX_BLOCKS, sleep = false): IState {
  return { o: balancedStart(seed, blocks, sleep), current: starter ?? (seed % 2 === 0 ? 0 : 1), turn: 0, over: false, winner: -1, log: [] };
}

/** Una partita da un totem scelto (regola della torta, puzzle): `starter` è chi muove per primo. */
export function createGameFrom(o: readonly number[], starter: 0 | 1): IState {
  return { o: [...o], current: starter, turn: 0, over: false, winner: -1, log: [] };
}

/** Mosse della partita: la prima mossa è limitata. */
function classicMoves(state: Pick<IState, 'o' | 'turn'>): IMove[] {
  const all = legalMoves(state.o);
  return state.turn === 0 ? all.filter((m) => m.steps <= firstMoveSteps(state.o.length)) : all;
}

/** Mosse permesse in questo momento della partita (la prima è limitata). */
export function movesFor(state: Pick<IState, 'o' | 'turn'>): IMove[] {
  return classicMoves(state);
}

/** Massimo di scatti per il gruppo che contiene `pos` in questo momento della partita. */
export function maxStepsFor(state: Pick<IState, 'o' | 'turn'>, pos: number): number {
  const g = groupInfo(state.o, pos);
  return state.turn === 0 ? Math.min(g.max, firstMoveSteps(state.o.length)) : g.max;
}

/** Gruppo che si muove: il gruppo incollato. */
export function groupFor(state: Pick<IState, 'o' | 'turn'>, pos: number) {
  return groupInfo(state.o, pos);
}

/** Mossa speciale: il tempo del turno è scaduto e il turno passa all'avversario senza muovere. */
export const PASS_STEPS = -9;
export const isPassMove = (m: IMove): boolean => m.steps === PASS_STEPS;
/** Il turno passa all'avversario (tempo scaduto). Chi dormiva si sveglia, la rabbia e il blocco della paura finiscono: era la mossa dell'avversario. */
export function passTurn(state: IState): IState {
  if (state.over) throw new Error('Partita finita');
  const me = state.current;
  const sl = state.sleep;
  return {
    ...state,
    current: me === 0 ? 1 : 0,
    turn: state.turn + 1,
    ...(sl ? { sleep: { ...sl, sleeper: -1, left: 0, ...(sl.rage ? { angry: -1 } : {}), angryAll: undefined, frightened: undefined, hot: undefined } } : {}),
    log: [...state.log, { player: me, move: { pos: -1, steps: PASS_STEPS }, gluedBelow: false, gluedAbove: false, timeout: true }],
  };
}

export function applyMove(state: IState, m: IMove): IState {
  if (isPassMove(m)) return passTurn(state);
  if (state.over) throw new Error('Partita finita');
  const g = groupInfo(state.o, m.pos);
  if (g.anchored || m.steps < 1 || m.steps > maxStepsFor(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  const o = turnGroup(state.o, { pos: g.lo, steps: m.steps });
  const done = isFinished(o);
  const locksAfter = locksFromOrientations(o);
  const locksBefore = locksFromOrientations(state.o);
  const gluedBelow = locksAfter[g.lo] && !locksBefore[g.lo];
  const gluedAbove = g.hi < state.o.length - 1 && locksAfter[g.hi + 1] && !locksBefore[g.hi + 1];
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
const keyOf = (o: readonly number[]): number => o.reduce((a, x) => a * 6 + x, 1); // parte da 1: totem di altezze diverse non collidono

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

/**
 * Esito esatto con gioco perfetto: chi muove vince? e tra quanti mezzi turni finisce la partita (chi vince cerca di finire
 * presto, chi perde di resistere il più possibile). Per un vincitore `plies` è sempre dispari: le sue mosse sono (plies+1)/2.
 */
export interface Solved {
  win: boolean;
  plies: number;
}
const solved = new Map<number, Solved>();
export function solve(o: readonly number[]): Solved {
  if (isFinished(o)) return { win: false, plies: 0 };
  const k = keyOf(o);
  const hit = solved.get(k);
  if (hit) return hit;
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const mv of legalMoves(o)) {
    const r = solve(turnGroup(o, mv));
    if (!r.win) bestWin = Math.min(bestWin, r.plies + 1);
    else worstLoss = Math.max(worstLoss, r.plies + 1);
  }
  const res: Solved = bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
  solved.set(k, res);
  return res;
}

/** Con la regola della prima mossa (un solo scatto), chi inizia vince con gioco perfetto da questo totem? */
export function startingPlayerWins(o: readonly number[]): boolean {
  return movesFor({ o: [...o], turn: 0 }).some((m) => {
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
export function forcedLoss(o: readonly number[], depth: number): boolean {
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
    if (w.length) return pick(w);
    // posizione persa: resiste il più a lungo possibile (l'avversario ha bisogno del maggior numero di mosse per vincere)
    const resist = moves.map((m) => solve(turnGroup(o, m)).plies);
    const best = Math.max(...resist);
    return pick(moves.filter((_, i) => resist[i] === best));
  }
  const winning = depth > 1 ? moves.filter((m) => forcedLoss(turnGroup(o, m), depth - 1)) : [];
  if (winning.length) return pick(winning);
  const safe = depth > 1 ? moves.filter((m) => !forced(turnGroup(o, m), depth - 1)) : moves;
  if (safe.length || depth <= 1) return pick(safe.length ? safe : moves);
  // nessuna mossa sembra salvarsi entro il suo orizzonte: ritarda la sconfitta quanto riesce a vedere
  const dist = moves.map((m) => lossDistance(turnGroup(o, m), depth - 1));
  const far = Math.max(...dist);
  return pick(moves.filter((_, i) => dist[i] === far));
}

/** Minimo numero di mezzi turni (entro `cap`) con cui chi muove da `o` può forzare la vittoria; Infinity se non lo vede. */
export function lossDistance(o: readonly number[], cap: number): number {
  for (let k = 1; k <= cap; k++) if (forced(o, k)) return k;
  return Infinity;
}

// ───────────────────────────── Partenza ─────────────────────────────

/**
 * Totem casuale con le regole di costruzione (le stesse del setup manuale con i dadi): ogni direzione da 0 a 5 a caso;
 * si rifà se la base guarda il fuoco o se ci sono troppi collegamenti già incollati (vedi isValidStart).
 */
export function randomStart(seed: number, blocks: number = MAX_BLOCKS): number[] {
  const rng = createRng(seed >>> 0);
  for (let i = 0; i < 1000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    if (isValidStart(o)) return o;
  }
  return Array.from({ length: blocks }, (_, k) => [3, 1, 4, 4, 2, 5][k % 6]);
}

const decoded = new Map<string, Uint8Array>();
function bit(b64: string, code: number): boolean {
  let bytes = decoded.get(b64);
  if (!bytes) {
    const raw = atob(b64);
    bytes = Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
    decoded.set(b64, bytes);
  }
  return ((bytes[code >> 3] >> (code & 7)) & 1) === 1;
}

/** Indice del totem nelle tabelle delle classi (somma di o[i]·6^i). */
export const startCode = (o: readonly number[]): number => o.reduce((c, v, i) => c + v * 6 ** i, 0);
/** Chi inizia vince con gioco perfetto (prima mossa di un solo scatto)? Da tabella, senza calcolo: vale per i totem validi a 3–6 blocchi. */
export const startFavorsFirst = (o: readonly number[], sleep = false): boolean | null => {
  const cls = (sleep ? START_CLASSES_SLEEP : START_CLASSES)[o.length];
  return cls ? bit(cls.first, startCode(o)) : null;
};

/**
 * Totem di partenza equilibrato: si sceglie con una moneta se deve vincere chi inizia o l'altro (50 e 50) e si estrae a caso tra i totem
 * validi di quella classe, scartando quelli «già decisi» in pochi mezzi turni. A lungo andare nessun lato è avvantaggiato, ma di volta in volta
 * non si può sapere quale lo è. Le classi sono in tabella (scripts/genStarts.ts): nessun calcolo, nemmeno sul server.
 */
export function balancedStart(seed: number, blocks: number = MAX_BLOCKS, sleep = false): number[] {
  const cls = (sleep ? START_CLASSES_SLEEP : START_CLASSES)[blocks];
  if (!cls) return randomStart(seed, blocks);
  const rng = createRng(seed >>> 0);
  const wantFirst = rng.next() < 0.5;
  for (let i = 0; i < 20_000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    if (!isValidStart(o)) continue;
    const c = startCode(o);
    if (bit(cls.quick, c) || bit(cls.first, c) !== wantFirst) continue;
    return o;
  }
  return randomStart(seed, blocks);
}

/**
 * Regole di costruzione: base non rivolta al fuoco e abbastanza collegamenti aperti, cioè almeno 3 e comunque al più due incollati
 * (3 blocchi: nessuno incollato; 4: al più uno; 5 e 6: al più due). Con meno collegamenti aperti il totem è quasi già finito e la
 * partita si decide in una o due mosse.
 */
export function isValidStart(o: readonly number[]): boolean {
  return o[0] !== 0 && locksFromOrientations(o).filter((x) => !x).length >= Math.max(3, o.length - 2);
}
