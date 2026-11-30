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
import { START_FIRST_VARIANT } from './startClassesVariants';

/** Altezze permesse del totem (numero di blocchi). */
export const HEIGHTS = [3, 4, 5, 6] as const;
export const MAX_BLOCKS = 6;
export const MIN_BLOCKS = 3;

export interface IMove {
  /** Un blocco qualsiasi del gruppo che gira (0 = base): si normalizza al blocco più basso del gruppo. */
  pos: number;
  /** ≥ 1 = rotazione; 0 = addormenta l'animale `pos`; −1 = fa arrabbiare l'animale `pos` (variante Rabbia). */
  steps: number;
  /** Inseguimento (steps = −4): posizione del secondo gruppo che ruota (−1 = nessuno: la seconda azione è sprecata). Variante Paura (steps = −2): posizione in cui la testa `pos` si sposta in verticale (le altre scivolano di conseguenza). */
  to?: number;
  /** Inseguimento (steps = −4): gli scatti scelti per l'inseguitore e per l'inseguito (1–5 ciascuno; il secondo è ignorato se `to` = −1). */
  r?: [number, number];
  /** «Caos e Ordine»: doppia mossa. Dopo la rotazione `pos`/`steps` se ne gioca una seconda, di seguito, che deve chiudere il totem (altrimenti l'azione non è possibile). */
  then?: { pos: number; steps: number };
}

/** Variante «Sonno» (docs/modalita-advanced.md): presente solo nelle partite che l'hanno scelta. */
export interface SleepState {
  /** Animale (posizione) che dorme, −1 = nessuno. */
  sleeper: number;
  /** Mosse ancora da giocare mentre dorme (si risveglia a inizio turno di chi l'ha addormentato: dura la sola mossa dell'avversario). */
  left: number;
  /** «Sonno e Rabbia» ripetibili: nessun limite d'uso per giocatore (restano i limiti: un solo effetto per animale, per partita, da chiunque, e uno alla volta). `used` e `rageUsed` non si impostano mai. */
  multi?: boolean;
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
  /**
   * Inseguimento: una volta per giocatore, al posto della mossa, due rotazioni a scelta su due teste. Si sceglie l'inseguitore (la testa su cui si accende l'effetto, che è l'unica a riceverlo)
   * e poi un inseguito tra le teste che gli stanno sopra; ognuna ruota da sola di 1–5 scatti a piacere (può staccare allineamenti e crearne di nuovi, anche chiudere il totem).
   * Se sopra l'inseguitore non c'è nessuna testa, ruota solo lui.
   */
  chase?: boolean;
  /** chaseUsed[giocatore]: ha già usato il suo Inseguimento. */
  chaseUsed?: [boolean, boolean];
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
}

export interface IState {
  o: number[];
  current: 0 | 1;
  turn: number;
  over: boolean;
  winner: -1 | 0 | 1;
  /** Mosse giocate (per la didascalia). Con il Sonno una mossa con `steps` 0 e `sleep` = posizione è «addormenta»; `broke` = animale che dorme il cui legame con il gruppo che ruota si è spezzato; `skipped` = giocatore che non aveva mosse e ha saltato il turno dopo questa mossa. */
  log: { player: 0 | 1; move: IMove; gluedBelow: boolean; gluedAbove: boolean; sleep?: number; rage?: number; rageWith?: number; detached?: boolean; wakeWin?: boolean; chase?: { first: number; second: number; r: [number, number] }; fear?: { animal: number; from: number; to: number }; stuck?: 0 | 1; broke?: number; skipped?: 0 | 1; timeout?: boolean; double?: { pos: number; steps: number }; bonus?: boolean }[];
  sleep?: SleepState;
  /**
   * Modalità «Caos e Ordine» (senza effetti): `open[pos]` = scatti già fatti dalla testa in `pos` a partire dal Fuoco (0..5; in Caos non torna mai a 0).
   * Finché una testa è a 0 si è in Caos (ogni testa gira da sola); poi inizia l'Ordine (regole classiche + doppia mossa di chiusura).
   */
  caos?: { open: number[] };
  /**
   * Varianti senza effetti: 'caccia' = la doppia mossa che chiude il totem (sempre disponibile nell'Ordine, mai suggerita);
   * 'bis' = se la tua mossa crea un allineamento puoi muovere ancora, ma la seconda mossa non può chiudere il totem e il turno finisce comunque;
   * 'bisobb' = come 'bis', ma la seconda mossa è obbligatoria (se ne esiste una che non chiude il totem).
   */
  rules?: Rules;
  /** 'bis': chi deve muovere ha appena creato un allineamento e può giocare una seconda mossa (facoltativa: si può terminare il turno). */
  bonus?: boolean;
}

export type Rules = 'caccia' | 'bis' | 'bisobb';
/** Le due versioni del Bis: seconda mossa facoltativa ('bis') oppure obbligatoria se esiste una mossa valida ('bisobb'). */
export const isBisRules = (r?: Rules): boolean => r === 'bis' || r === 'bisobb';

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
export function createGameFrom(o: readonly number[], starter: 0 | 1, rules?: Rules): IState {
  return { o: [...o], current: starter, turn: 0, over: false, winner: -1, log: [], ...(rules ? { rules } : {}) };
}

/** Giro massimo di una testa in Caos: 5 scatti dal Fuoco (con 6 tornerebbe a 0°, cosa che in Caos non è mai permessa). */
export const CAOS_MAX = 5;
/** La partita «Caos e Ordine» è in Caos? (Finché almeno una testa non ha mai lasciato il Fuoco.) */
export const inCaos = (state: Pick<IState, 'caos' | 'over'>): boolean => !state.over && !!state.caos && state.caos.open.some((u) => u === 0);
/** Teste che devono ancora lasciare il Fuoco. */
export const caosLeft = (state: Pick<IState, 'caos'>): number => (state.caos ? state.caos.open.filter((u) => u === 0).length : 0);

/** Una testa che gira da sola in Caos: gli scatti ai vicini (per le pietre colorate). */
export function caosGroupInfo(o: readonly number[], pos: number, max: number): { lo: number; hi: number; below: number; above: number; max: number; anchored: boolean } {
  return { lo: pos, hi: pos, below: pos > 0 ? mod6(o[pos - 1] - o[pos]) : mod6(-o[0]), above: pos < o.length - 1 ? mod6(o[pos + 1] - o[pos]) : Infinity, max, anchored: false };
}

/** Mosse della partita senza considerare il Caos: la prima mossa è limitata. */
function classicMoves(state: Pick<IState, 'o' | 'turn'>): IMove[] {
  const all = legalMoves(state.o);
  return state.turn === 0 ? all.filter((m) => m.steps <= firstMoveSteps(state.o.length)) : all;
}

/** La mossa bis: si termina il turno senza giocare la seconda mossa. */
export const SKIP_STEPS = -8;
export const isSkipMove = (m: IMove): boolean => m.steps === SKIP_STEPS;
/** La mossa ha creato un nuovo allineamento (anche con il Fuoco)? */
export function createsLock(before: readonly number[], after: readonly number[]): boolean {
  const a = locksFromOrientations(before);
  return locksFromOrientations(after).some((v, i) => v && !a[i]);
}

type MovesCtx = Pick<IState, 'o' | 'turn'> & Partial<Pick<IState, 'caos' | 'over' | 'bonus' | 'rules'>>;

/** Mosse permesse in questo momento della partita (la prima è limitata a un solo scatto; in Caos ogni testa gira da sola; con la mossa bis la seconda non chiude e si può terminare il turno). */
export function movesFor(state: MovesCtx): IMove[] {
  if (state.caos && inCaos({ caos: state.caos, over: !!state.over })) {
    const out: IMove[] = [];
    for (let p = 0; p < state.o.length; p++) for (let k = 1; k <= CAOS_MAX - state.caos.open[p]; k++) out.push({ pos: p, steps: k });
    return out;
  }
  if (state.bonus) {
    const seconds = legalMoves(state.o).filter((m) => !isFinished(turnGroup(state.o, m)));
    // seconda mossa obbligatoria: si può terminare il turno solo se non ce ne sono
    return state.rules === 'bisobb' && seconds.length ? seconds : [...seconds, { pos: -1, steps: SKIP_STEPS }];
  }
  return classicMoves(state);
}

/** Massimo di scatti per il gruppo che contiene `pos` in questo momento della partita. */
export function maxStepsFor(state: MovesCtx, pos: number): number {
  if (state.caos && inCaos({ caos: state.caos, over: !!state.over })) return CAOS_MAX - state.caos.open[pos];
  const g = groupInfo(state.o, pos);
  return state.turn === 0 ? Math.min(g.max, firstMoveSteps(state.o.length)) : g.max;
}

/** Gruppo che si muove: in Caos una testa sola, altrimenti il gruppo incollato. */
export function groupFor(state: MovesCtx, pos: number) {
  if (state.caos && inCaos({ caos: state.caos, over: !!state.over })) return caosGroupInfo(state.o, pos, maxStepsFor(state, pos));
  return groupInfo(state.o, pos);
}

/**
 * Una mossa classica che chiude il totem da `o` (se esiste): serve al solutore e ai bot per la doppia mossa di chiusura.
 */
export function closingMove(o: readonly number[]): IMove | null {
  for (const m of legalMoves(o)) if (isFinished(turnGroup(o, m))) return m;
  return null;
}

/** Messaggio dell'errore quando la doppia mossa non chiude il totem: l'azione non è possibile e la partita resta com'era. */
export const DOUBLE_FAIL = 'Azione non possibile';

/** Tutte le doppie mosse che chiudono il totem da qui (solo nell'Ordine di «Caos e Ordine»). Servono ai bot e a «Rivedi»: l'app non le suggerisce mai. */
export function doubleMoves(state: Pick<IState, 'o' | 'turn' | 'over'> & Partial<Pick<IState, 'caos' | 'rules'>>): IMove[] {
  if (state.rules !== 'caccia' || (state.caos && inCaos({ caos: state.caos, over: !!state.over })) || state.over) return [];
  const out: IMove[] = [];
  for (const m of classicMoves(state)) {
    const q = turnGroup(state.o, m);
    if (isFinished(q)) continue;
    for (const c of legalMoves(q)) if (isFinished(turnGroup(q, c))) out.push({ pos: m.pos, steps: m.steps, then: { pos: c.pos, steps: c.steps } });
  }
  return out;
}

/** Mosse semplici più le doppie che chiudono. */
export const caosMoves = (state: IState): IMove[] => [...movesFor(state), ...doubleMoves(state)];

/** Nuova partita «Caos e Ordine»: il totem parte tutto allineato al Fuoco. */
export function createCaosGame(blocks: number, starter: 0 | 1, rules: Rules = 'caccia'): IState {
  return { o: new Array(blocks).fill(0), current: starter, turn: 0, over: false, winner: -1, log: [], caos: { open: new Array(blocks).fill(0) }, rules };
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
    bonus: undefined,
    ...(sl ? { sleep: { ...sl, sleeper: -1, left: 0, ...(sl.rage ? { angry: -1 } : {}), angryAll: undefined, frightened: undefined } } : {}),
    log: [...state.log, { player: me, move: { pos: -1, steps: PASS_STEPS }, gluedBelow: false, gluedAbove: false, timeout: true }],
  };
}

export function applyMove(state: IState, m: IMove): IState {
  if (isPassMove(m)) return passTurn(state);
  if (state.over) throw new Error('Partita finita');
  const keep = { ...(state.rules ? { rules: state.rules } : {}) };
  if (isSkipMove(m)) {
    // mossa bis: si termina il turno senza giocare la seconda mossa
    if (!state.bonus || (state.rules === 'bisobb' && movesFor(state).some((x) => !isSkipMove(x)))) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
    return {
      o: state.o,
      current: state.current === 0 ? 1 : 0,
      turn: state.turn + 1,
      over: false,
      winner: -1,
      log: [...state.log, { player: state.current, move: { pos: -1, steps: SKIP_STEPS }, gluedBelow: false, gluedAbove: false, bonus: true }],
      ...(state.caos ? { caos: state.caos } : {}),
      ...keep,
    };
  }
  if (state.caos && inCaos(state)) {
    // Caos: una testa gira da sola, da 1 scatto fino al giro massimo; nessun incollaggio e nessun Makoka
    if (m.pos < 0 || m.pos >= state.o.length || m.steps < 1 || m.steps > maxStepsFor(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
    const o = [...state.o];
    o[m.pos] = mod6(o[m.pos] + m.steps);
    const open = state.caos.open.map((u, p) => (p === m.pos ? u + m.steps : u));
    return {
      o,
      current: state.current === 0 ? 1 : 0,
      turn: state.turn + 1,
      over: false,
      winner: -1,
      log: [...state.log, { player: state.current, move: { pos: m.pos, steps: m.steps }, gluedBelow: false, gluedAbove: false }],
      caos: { open },
      ...keep,
    };
  }
  const g = groupInfo(state.o, m.pos);
  if (g.anchored || m.steps < 1 || m.steps > maxStepsFor(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  let o = turnGroup(state.o, { pos: g.lo, steps: m.steps });
  let done = isFinished(o);
  // mossa bis: la seconda mossa non può chiudere il totem
  if (state.bonus && done) throw new Error(DOUBLE_FAIL);
  const locksAfter = locksFromOrientations(o);
  const locksBefore = locksFromOrientations(state.o);
  const gluedBelow = locksAfter[g.lo] && !locksBefore[g.lo];
  const gluedAbove = g.hi < state.o.length - 1 && locksAfter[g.hi + 1] && !locksBefore[g.hi + 1];
  // «Caccia»: doppia mossa esplicita. La seconda rotazione si fa dopo la prima (con i gruppi ricalcolati) e conta solo se chiude il totem
  let double: { pos: number; steps: number } | undefined;
  if (state.rules === 'caccia' && m.then && !done) {
    const g2 = groupInfo(o, m.then.pos);
    if (g2.anchored || m.then.steps < 1 || m.then.steps > g2.max) throw new Error(DOUBLE_FAIL);
    const o2 = turnGroup(o, { pos: g2.lo, steps: m.then.steps });
    if (!isFinished(o2)) throw new Error(DOUBLE_FAIL);
    double = { pos: g2.lo, steps: m.then.steps };
    o = o2;
    done = true;
  }
  // «Bis»: una mossa che crea un allineamento (e non è la seconda) dà diritto a una seconda mossa
  const bonus = isBisRules(state.rules) && !state.bonus && !done && createsLock(state.o, o);
  return {
    o,
    current: done || bonus ? state.current : state.current === 0 ? 1 : 0,
    turn: state.turn + 1,
    over: done,
    winner: done ? state.current : -1,
    log: [...state.log, { player: state.current, move: { pos: g.lo, steps: m.steps, ...(double ? { then: double } : {}) }, gluedBelow, gluedAbove, ...(double ? { double } : {}), ...(state.bonus ? { bonus: true } : {}) }],
    ...(bonus ? { bonus: true } : {}),
    ...(state.caos ? { caos: state.caos } : {}),
    ...keep,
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

/** Chi inizia vince con gioco perfetto da questo totem, nelle varianti Caccia e Bis? (da tabella; null fuori dalle altezze 4–6) */
export const startFavorsFirstVariant = (o: readonly number[], rules: Rules): boolean | null => {
  const t = START_FIRST_VARIANT[rules][o.length];
  return t ? bit(t, startCode(o)) : null;
};
/** Totem di partenza equilibrato per le varianti Caccia e Bis: come `balancedStart`, con le loro tabelle. */
export function balancedStartVariant(seed: number, blocks: number, rules: Rules): number[] {
  const t = START_FIRST_VARIANT[rules][blocks];
  if (!t) return randomStart(seed, blocks);
  const rng = createRng(seed >>> 0);
  const wantFirst = rng.next() < 0.5;
  for (let i = 0; i < 20_000; i++) {
    const o = Array.from({ length: blocks }, () => rng.int(6));
    if (!isValidStart(o)) continue;
    if (bit(t, startCode(o)) !== wantFirst) continue;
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
