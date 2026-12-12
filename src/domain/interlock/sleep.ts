/**
 * Variante «Sonno» (opzionale alla creazione della partita). una volta per giocatore e per partita, al posto della rotazione, si
 * addormenta un animale a scelta (anche allineato). L'animale dorme durante la sola mossa dell'avversario: è congelato (non ruota)
 * ed è un MURO: non si allinea con nessuno e non si può scavalcare (chi sta sopra non ha limiti dal basso e non può allinearsi
 * al Fuoco attraverso di lui); si risveglia a inizio turno di chi l'ha addormentato. Finché un
 * animale dorme nessuno può addormentarne un altro. Il totem è finito quando TUTTI i blocchi sono allineati (anche se uno dorme).
 * Al risveglio i legami si ricalcolano per uguaglianza (un legame con lui può essersi rotto). Chi non ha mosse legali SALTA IL TURNO (l'animale che
 * dorme si sveglia e muove ancora chi ha appena mosso). Come nel Classico la
 * prima mossa della partita è una rotazione di un solo scatto (niente sonno al primo turno).
 * Misure e motivazioni: docs/modalita-advanced.md, scripts/lab/sleepLab.ts.
 *
 * Una mossa è un IMove: `steps` ≥ 1 = rotazione del gruppo che contiene `pos`; `steps` 0 = addormenta il blocco `pos`.
 */
import { mod6 } from '../model/orientation';
import { createGameFrom, firstMoveSteps, isPassMove, passTurn, type IMove, type IState, type SleepState } from './model';
import { spezzaBotMove } from './spezzaBot';

export const NO_SLEEP: SleepState = { sleeper: -1, left: 0, used: [false, false], slept: [] };
export const withSleep = (g: IState, fireLast = false, rage = false, fear = false, v2 = false): IState => ({
  ...g,
  sleep: {
    sleeper: -1,
    left: 0,
    used: [false, false],
    slept: [],
    ...(fireLast ? { fireLast: true } : {}),
    ...(rage ? { rage: true, angry: -1, rageUsed: [false, false] as [boolean, boolean] } : {}),
    ...(fear ? { fear: true, fearUsed: [false, false] as [boolean, boolean], perm: g.o.map((_, i) => i) } : {}),
    ...(v2 ? { v2: true } : {}),
  },
});
/** Tre giri: effetti (gettoni) a testa per tutta la partita, e quanti se ne aggiungono allo spareggio (giro 3 sull'1-1), fino a `TOKENS`. */
export const TOKENS = 3;
export const TIEBREAK_REFILL = 1;
/**
 * Partita «Tre giri»: totem allineato al Fuoco con l'apertura a teste singole, poi il gioco base; al meglio di tre giri (`target` 2, Tre Lune)
 * o un giro solo (`target` 1, Scintilla). Dal 03/12/2026 con i gettoni (docs/analisi-indipendente/07-gettoni-e-spareggio.md): ognuno ha
 * `tokens` effetti per tutta la partita, ciascuno a scelta Sonno o Rabbia; si usano dopo l'apertura, al posto di una mossa, uno alla volta,
 * e ogni animale ne riceve al massimo uno per giro. Allo spareggio un gettone in più a testa (fino a `TOKENS`). `tokens` 0 = gioco base senza effetti.
 */
/**
 * Il gioco ufficiale: Tre Lune (`target` 2) o Scintilla (1), con le Magie (gettoni), dal 07/12/2026 il Volo e dal 12/12/2026 il Balzo
 * (`volo` e `balzo` = false solo per prove e misure; senza Volo non c'è Balzo, salvo che lo si chieda). `fireOpen`: apertura «dal Fuoco»,
 * la usano le partite senza Magie dell'app e dell'online (vedi `SleepState.fireOpen`). `libera`: Volo e Balzo anche da allineati
 * (`SleepState.libera`, «variante libera» delle partite senza Magie).
 */
export const withRounds = (g: IState, target = 2, tokens = TOKENS, volo = true, balzo = volo, fireOpen = false, libera = false): IState => {
  const base = withSleep({ ...g, o: g.o.map(() => 0) }, false, tokens > 0, false, false);
  const tk: [number, number] = [tokens, tokens];
  return {
    ...base,
    sleep: {
      ...base.sleep!,
      used: [true, true],
      ...(tokens > 0 ? { rageUsed: [true, true] as [boolean, boolean], tok: tk, tokG: tk } : {}),
      open: g.o.map(() => 0),
      rounds: { pts: [0, 0], lap: 1, ...(target !== 2 ? { target } : {}) },
      ...(volo || balzo ? { perm: g.o.map((_, i) => i) } : {}),
      ...(volo ? { volo: true } : {}),
      ...(balzo ? { balzo: true, jumped: [] } : {}),
      ...(fireOpen ? { fireOpen: true } : {}),
      ...(libera ? { libera: true } : {}),
    },
  };
};
/** Tre giri con i gettoni: effetti ancora in mano a quel giocatore (−1 = partita senza gettoni). */
export const tokensLeft = (s: Pick<IState, 'sleep'>, p: 0 | 1): number => s.sleep?.tok?.[p] ?? -1;
const spendTok = (t: [number, number], me: 0 | 1): [number, number] => (me === 0 ? [t[0] - 1, t[1]] : [t[0], t[1] - 1]);
/**
 * «Spezza e Sigilla» (ritirata dall'app, resta per riprenderla: docs/analisi-indipendente/04-spezza-e-sigilla.md): una partita dei Tre giri con
 * la rottura dei gruppi, i sigilli e le teste in lite.
 */
export const withSpezza = (g: IState): IState => ({ ...g, sleep: { ...g.sleep!, spezza: true, seals: [] } });
/** Colori delle coppie in lite (uno per giunto): rosso, viola, nero, arancio, verde acqua, blu. */
export const FEUD_COLORS = ['#e0484f', '#9b5cf6', '#3a3436', '#e8892b', '#2ba59a', '#4a7bd9'] as const;
/**
 * Spezza e Sigilla: le teste «in lite» adesso, cioè ai lati del giunto appena spezzato (la testa sopra e quella sotto; dal Fuoco, la sola base):
 * nella mossa dell'avversario non si possono riallineare. Ogni coppia ha il colore del suo giunto.
 */
export function feuds(state: Pick<IState, 'o' | 'sleep'>): { joint: number; heads: number[]; color: string }[] {
  const j = state.sleep?.hot;
  if (j === undefined || j < 0) return [];
  return [{ joint: j, heads: j === 0 ? [0] : [j - 1, j], color: FEUD_COLORS[j % FEUD_COLORS.length] }];
}
/** È una partita con «Spezza e Sigilla»? */
export const isSpezza = (s: Pick<IState, 'sleep'>): boolean => !!s.sleep?.spezza;
export const isSplitMove = (m: IMove): boolean => m.steps === -3;
/** Giunti sigillati: sealed[i] = il giunto sotto la testa i (0 = base e Fuoco) non si può più spezzare in questo giro. */
export function sealedJoints(state: Pick<IState, 'o' | 'sleep'>): boolean[] {
  const s = state.sleep?.seals ?? [];
  return state.o.map((_, i) => s.includes(i));
}
/**
 * Spezza: il pezzo che gira partendo dalla testa `pos` (lei e le teste incollate sopra, fino alla cima del suo gruppo), oppure null se da lì non si
 * può spezzare: in apertura, se `pos` è la testa più bassa di un gruppo libero (quella è una rotazione normale), o se il giunto sotto è sigillato.
 * La base di un gruppo fermo sul Fuoco si può staccare dal Fuoco (giunto 0). Si gira in senso orario fino al primo allineamento con la testa sopra
 * il gruppo (al massimo 5 scatti): dal basso non c'è limite, la testa da cui si stacca tornerebbe allineata solo dopo un giro intero.
 */
export function splitInfo(state: Pick<IState, 'o' | 'sleep' | 'over'>, pos: number): { lo: number; hi: number; members: number[]; above: number; max: number } | null {
  const sl = state.sleep;
  if (!sl?.spezza || state.over || inOpening(state)) return null;
  const g = sleepGroupInfo(state.o, sl.sleeper, pos);
  if (!g) return null;
  if (pos === g.lo && !g.anchored) return null;
  if ((sl.seals ?? []).includes(pos)) return null;
  const members = g.members.filter((q) => q >= pos);
  // il giunto appena spezzato dall'avversario (sopra il pezzo) non si richiude in questa mossa
  const max = sl.hot !== undefined && g.hi + 1 === sl.hot ? Math.min(g.above - 1, 5) : Math.min(g.above, 5);
  return { lo: pos, hi: g.hi, members, above: g.above, max };
}
function splitMoves(state: MoveCtx): IMove[] {
  if (!state.sleep?.spezza || state.over || inOpening(state)) return [];
  const out: IMove[] = [];
  for (let p = 0; p < state.o.length; p++) {
    const sp = splitInfo(state, p);
    if (sp) for (let s = 1; s <= sp.max; s++) out.push({ pos: p, steps: -3, to: s });
  }
  return out;
}
/** Spezza dalla testa `pos` di `steps` scatti completa il totem? */
export function splitFinishes(state: Pick<IState, 'o' | 'sleep' | 'over'>, pos: number, steps: number): boolean {
  const sp = splitInfo(state, pos);
  return !!sp && state.o.every((x, i) => (sp.members.includes(i) ? (x + steps) % 6 : x) === 0);
}
/** È una partita «Tre giri»? */
export const isRounds = (s: Pick<IState, 'sleep'>): boolean => !!s.sleep?.rounds;
/** Gruppo che contiene `pos`, per la schermata. */
export function groupAt(state: Pick<IState, 'o' | 'sleep'>, pos: number): AwakeGroup | null {
  return sleepGroupInfo(state.o, state.sleep?.sleeper ?? -1, pos);
}
/** Collari da disegnare per lo stato (in apertura nessuno; altrimenti come `sleepLocked`). */
export function stateLocks(state: Pick<IState, 'o' | 'sleep' | 'over'>): boolean[] {
  if (inOpening(state)) return state.o.map(() => false);
  return sleepLocked(state.o, state.sleep?.sleeper ?? -1);
}
/** La rotazione del gruppo `pos` di `steps` scatti completa il totem? */
export function rotationFinishes(state: Pick<IState, 'o' | 'sleep'>, pos: number, steps: number): boolean {
  const g = sleepGroupInfo(state.o, state.sleep?.sleeper ?? -1, pos);
  return !!g && state.o.every((x, i) => (g.members.includes(i) ? (x + steps) % 6 : x) === 0);
}
export const isFearMove = (m: IMove): boolean => m.steps === -2;
/** Animale (indice di partenza) che sta ora in `pos`. */
export const animalAt = (state: Pick<IState, 'sleep'>, pos: number): number => state.sleep?.perm?.[pos] ?? pos;
export const isSleepMove = (m: IMove): boolean => m.steps === 0;
/** Quale effetto ha ricevuto l'animale `pos` in questa partita (null = nessuno). */
export function effectOfAnimal(state: Pick<IState, 'sleep'>, pos: number): 'sleep' | 'rage' | 'fear' | null {
  const s = state.sleep;
  const k = s ? s.slept.indexOf(pos) : -1;
  if (!s || k < 0) return null;
  const f = s.fx?.[k] ?? 'z';
  return f === 'r' ? 'rage' : f === 'f' ? 'fear' : 'sleep';
}
export const isRageMove = (m: IMove): boolean => m.steps === -1;

/** Un gruppo di blocchi svegli incollati tra loro (un animale che dorme, in mezzo, non ne fa parte). */
export interface AwakeGroup {
  members: number[];
  lo: number;
  hi: number;
  /** Posizione del blocco sveglio sotto il gruppo (−1 = il Fuoco, −2 = nessuno: sotto c'è l'animale che dorme, un muro). */
  belowIdx: number;
  /** Posizione del blocco sveglio sopra il gruppo (−1 = nessuno: in cima o sotto l'animale che dorme). */
  aboveIdx: number;
  /** Scatti per allinearsi al blocco sotto e a quello sopra (Infinity se non c'è). */
  below: number;
  above: number;
  max: number;
  anchored: boolean;
}

/**
 * Gruppi di blocchi svegli incollati. L'animale che dorme divide il totem in due parti che non si toccano: sotto di lui (con il Fuoco)
 * e sopra di lui (senza Fuoco e senza blocco sotto: nessun limite dal basso). Senza animale che dorme è il Classico.
 */
export function awakeGroups(o: readonly number[], sleeper: number): AwakeGroup[] {
  const segments: number[][] = [];
  const lower: number[] = [];
  const upper: number[] = [];
  for (let i = 0; i < o.length; i++) {
    if (i === sleeper) continue;
    (sleeper >= 0 && i > sleeper ? upper : lower).push(i);
  }
  if (lower.length) segments.push(lower);
  if (upper.length) segments.push(upper);
  const out: AwakeGroup[] = [];
  for (const up of segments) {
    const fromBase = up[0] === 0; // solo la parte che parte dal blocco 0 tocca il Fuoco
    let a = 0;
    while (a < up.length) {
      let b = a;
      while (b + 1 < up.length && o[up[b + 1]] === o[up[a]]) b++;
      const first = up[a];
      const last = up[b];
      const anchored = fromBase && a === 0 && o[first] === 0;
      const belowIdx = a > 0 ? up[a - 1] : fromBase ? -1 : -2;
      const aboveIdx = b < up.length - 1 ? up[b + 1] : -1;
      const below = belowIdx === -2 ? Infinity : mod6((belowIdx < 0 ? 0 : o[belowIdx]) - o[first]);
      const above = aboveIdx < 0 ? Infinity : mod6(o[aboveIdx] - o[last]);
      out.push({ members: up.slice(a, b + 1), lo: first, hi: last, belowIdx, aboveIdx, below: anchored ? 0 : below, above, max: anchored ? 0 : Math.min(below, above, 5), anchored });
      a = b + 1;
    }
  }
  return out;
}

export function sleepGroupInfo(o: readonly number[], sleeper: number, pos: number): AwakeGroup | null {
  return awakeGroups(o, sleeper).find((g) => g.members.includes(pos)) ?? null;
}

const sleeperOf = (s: Pick<IState, 'sleep'>) => s.sleep?.sleeper ?? -1;

/**
 * «Il Fuoco per ultimo»: massimo di scatti del gruppo `g` senza portare la base sul Fuoco (a meno che quella mossa faccia Makoka).
 * Solo il gruppo che parte dalla base (con il Fuoco sotto) ne è toccato: lo scatto vietato è quello che lo allinea al Fuoco.
 */
function fireCap(o: readonly number[], g: AwakeGroup): number {
  if (g.anchored || g.belowIdx !== -1 || g.max < g.below) return g.max;
  return allZero(rotated(o, g.members, g.below)) ? g.max : g.max - 1;
}
type MoveCtx = Pick<IState, 'o' | 'turn' | 'current' | 'over' | 'sleep'>;
/** Il legame `l` (tra il blocco l−1 e il blocco l; il legame 0 è quello con il Fuoco) è chiuso? */
const linkClosed = (o: readonly number[], l: number) => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
/** La mossa da `o` a `o2` chiude un collegamento che riguarda l'animale arrabbiato `an` (con un vicino o, se è la base, con il Fuoco)? */
function closesAngryLink(o: readonly number[], o2: readonly number[], an: number): boolean {
  return [an, an + 1].some((l) => l < o.length && !linkClosed(o, l) && linkClosed(o2, l));
}
/** Teste arrabbiate adesso (nella versione torneo 2 sono due: quella scelta e un vicino a scelta). */
export const angrySet = (s: Pick<IState, 'sleep'>): number[] => s.sleep?.angryAll ?? ((s.sleep?.angry ?? -1) >= 0 ? [s.sleep!.angry!] : []);
/** La mossa da `o` a `o2` chiude un collegamento che riguarda una delle teste arrabbiate? */
function closesAngry(state: Pick<IState, 'sleep' | 'o'>, o: readonly number[], o2: readonly number[]): boolean {
  const set = angrySet(state);
  return set.some((an) => closesAngryLink(o, o2, an));
}
// ───────────────────────────── Variante da torneo: l'apertura ─────────────────────────────

/** Giro massimo di una testa in Caos: 5 scatti dal Fuoco. Con 6 tornerebbe orientata verso il Fuoco (0°), cosa che in Caos non è mai permessa. */
export const OPEN_MAX = 5;
/** L'apertura della variante da torneo è in corso? (Finché almeno una testa non è mai stata mossa dal Fuoco.) */
export const inOpening = (state: Pick<IState, 'sleep' | 'over'>): boolean => !state.over && !!state.sleep?.open && state.sleep.open.some((u) => u === 0);
/** Teste che devono ancora lasciare il Fuoco. */
export const openingLeft = (state: Pick<IState, 'sleep'>): number => (state.sleep?.open ? state.sleep.open.filter((u) => u === 0).length : 0);
/** Giro già compiuto (0..5 scatti dal Fuoco) dalla testa che sta in `pos`. */
export const openTurns = (state: Pick<IState, 'sleep'>, pos: number): number => state.sleep?.open?.[animalAt(state, pos)] ?? 0;
/**
 * Apertura «dal Fuoco»: collegamenti permessi fra teste già girate. Nessuno a ogni altezza dal 12/12/2026 (prima 1, a 6 teste 2): stessa
 * profondità (dopo l'apertura si raggiungono le stesse posizioni), nessuna trappola né ricetta facile, regola più semplice da dire.
 */
export const fireOpenLinks = (_n: number): number => 0;
/**
 * Apertura «dal Fuoco»: la testa in `pos` può girare di `steps`? Solo se è ancora davanti al Fuoco e se, dopo, i collegamenti fra teste
 * già girate (vicine che guardano dalla stessa parte) non sono più di `fireOpenLinks`.
 */
function fireOpenAllows(state: Pick<IState, 'o' | 'sleep'>, pos: number, steps: number): boolean {
  if (openTurns(state, pos) > 0) return false;
  const o2 = rotated(state.o, [pos], steps);
  const turned = (q: number) => q === pos || openTurns(state, q) > 0;
  let links = 0;
  for (let q = 0; q + 1 < o2.length; q++) if (turned(q) && turned(q + 1) && o2[q] === o2[q + 1]) links++;
  return links <= fireOpenLinks(o2.length);
}
/**
 * Mosse di rotazione in apertura: una testa qualsiasi (non quella che dorme) ruota da sola di 1..5 scatti, senza oltrepassare il Fuoco;
 * nessun incollaggio e nessun limite sulla prima mossa. La Rabbia vale come sempre: l'arrabbiato non può chiudere collegamenti.
 */
function openingMoves(state: MoveCtx): IMove[] {
  const out: IMove[] = [];
  const sl = sleeperOf(state);
  for (let p = 0; p < state.o.length; p++) {
    if (p === sl) continue;
    if (frightenedAt(state, p)) continue; // testa impaurita: bloccata per tutta la mossa dell'avversario
    const max = Math.min(5, OPEN_MAX - openTurns(state, p));
    const fire = !!state.sleep?.fireOpen;
    for (let s = 1; s <= max; s++) if (!closesAngry(state, state.o, rotated(state.o, [p], s)) && (!fire || fireOpenAllows(state, p, s))) out.push({ pos: p, steps: s });
  }
  return out;
}
/** Scatti legali in apertura per la testa in `pos` (con l'apertura «dal Fuoco» possono non essere 1..max di seguito). */
export const openingSteps = (state: MoveCtx, pos: number): number[] => openingMoves(state).filter((m) => m.pos === pos).map((m) => m.steps);

/** La testa in `pos` è impaurita e quindi bloccata (versione torneo 2: dopo la Paura non gira per tutta la mossa dell'avversario)? */
export const frightenedAt = (state: Pick<IState, 'sleep'>, pos: number): { pos: number; owner: 0 | 1 } | undefined => state.sleep?.frightened?.find((f) => f.pos === pos);
function rotationMoves(state: MoveCtx, restrict: boolean): IMove[] {
  if (inOpening(state)) return openingMoves(state);
  const out: IMove[] = [];
  const all: IMove[] = [];
  for (const g of awakeGroups(state.o, sleeperOf(state))) {
    if (g.members.some((q) => frightenedAt(state, q))) continue; // un gruppo con una testa impaurita non gira
    const max0 = restrict ? fireCap(state.o, g) : g.max;
    let max = max0;
    if (state.turn === 0) max = Math.min(max, firstMoveSteps(state.o.length));
    const hot = state.sleep?.hot;
    for (let s = 1; s <= max; s++) {
      // Spezza e Sigilla: il giunto appena spezzato non si richiude nella mossa subito dopo
      if (hot !== undefined && ((g.lo === hot && s === g.below) || (g.hi + 1 === hot && s === g.above))) continue;
      const m = { pos: g.lo, steps: s };
      all.push(m);
      // Rabbia: durante la mossa dell'avversario l'animale arrabbiato non può chiudere nessun collegamento
      if (!closesAngry(state, state.o, rotated(state.o, g.members, s))) out.push(m);
    }
  }
  return out; // con la Rabbia può non restare nessuna mossa: chi deve muovere perde (vedi `finish` in applySleepMove)
}
// ───────────────────────────── Paura ─────────────────────────────

/** Si può usare la Paura adesso? (Una volta per giocatore; mai alla prima mossa; solo se non c'è già un sonno o una rabbia in corso.) */
export function canFear(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.fear && !state.over && state.turn > 0 && !s.fearUsed![state.current] && s.sleeper < 0 && (s.angry ?? -1) < 0;
}
/** Lo spostamento della testa `from` nella posizione `to`: orientamenti e posizioni (per ogni posto, quale posizione di prima ci sta). */
function fearShift(o: readonly number[], from: number, to: number): { o: number[]; ids: number[] } {
  const ids = o.map((_, k) => k);
  ids.splice(from, 1);
  ids.splice(to, 0, from);
  return { o: ids.map((k) => o[k]), ids };
}
/** Le mosse di Paura (tutte, o solo quelle della testa `pos`): la testa si sposta altrove cambiando davvero il totem; può rompere allineamenti e crearne di nuovi. */
export function fearMoves(state: MoveCtx, pos?: number): IMove[] {
  const out: IMove[] = [];
  if (!canFear(state)) return out;
  const o = state.o;
  for (let i = 0; i < o.length; i++) {
    if ((pos !== undefined && i !== pos) || state.sleep!.slept.includes(i)) continue;
    for (let j = 0; j < o.length; j++) {
      if (j === i) continue;
      const { o: o2 } = fearShift(o, i, j);
      if (o2.every((v, k) => v === o[k])) continue; // niente mosse a vuoto
      out.push({ pos: i, steps: -2, to: j });
    }
  }
  return out;
}
/** Può quella testa essere spostata (c'è almeno una destinazione valida)? */
export const canFearAnimal = (state: MoveCtx, pos: number): boolean => fearMoves(state, pos).some((m) => m.steps === -2);

// ───────────────────────────── Volo ─────────────────────────────

/** Modalità «Volo»: la partita (Tre Lune o Scintilla) in cui aquila e gufo possono scendere al posto di una mossa. */
export const withVolo = (g: IState): IState => ({ ...g, sleep: { ...g.sleep!, volo: true, perm: g.o.map((_, i) => i) } });
export const isVoloMove = (m: IMove): boolean => m.steps === -4;
/** In `pos` c'è un uccello (gufo o aquila: le due teste più in alto del totem di partenza)? */
export const isBirdAt = (state: Pick<IState, 'sleep' | 'o'>, pos: number): boolean => animalAt(state, pos) >= state.o.length - 2;
/** Si può volare adesso? Dopo l'apertura, anche mentre una testa dorme o è arrabbiata. */
export function canVolo(state: Pick<IState, 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.volo && !state.over && !inOpening(state);
}
/**
 * I voli (tutti, o solo quelli dell'uccello in `pos`): un uccello non allineato scende in un posto più basso, non quello dell'altro uccello;
 * con la Rabbia non può chiudere un collegamento della testa arrabbiata (che scivola con le altre). L'uccello che dorme non vola; la testa
 * che dorme, se scavalcata, scivola con le altre (e dorme ancora dove arriva).
 */
export function voloMoves(state: MoveCtx, pos?: number): IMove[] {
  const out: IMove[] = [];
  if (!canVolo(state)) return out;
  const o = state.o;
  const angry = angrySet(state);
  const free = !!state.sleep?.libera;
  for (let i = 0; i < o.length; i++) {
    if ((pos !== undefined && i !== pos) || i === state.sleep!.sleeper || !isBirdAt(state, i) || (!free && isAlignedAt(o, i))) continue;
    for (let j = 0; j < i; j++) {
      if (isBirdAt(state, j)) continue;
      const { o: o2, ids } = fearShift(o, i, j);
      if (o2.every((v, k) => v === o[k])) continue; // niente voli a vuoto
      if (angry.some((an) => shiftClosesAngry(o, o2, ids, an))) continue;
      out.push({ pos: i, steps: -4, to: j });
    }
  }
  return out;
}
/**
 * Dopo uno spostamento (`ids[k]` = posizione di prima della testa che finisce in k) la testa arrabbiata `an` si trova allineata con una testa
 * (o, se è finita alla base, con il Fuoco) con cui prima non lo era?
 */
export function shiftClosesAngry(o: readonly number[], o2: readonly number[], ids: readonly number[], an: number): boolean {
  const b = ids.indexOf(an);
  const before = (l: number): boolean => (l === 0 ? ids[0] === 0 && o[0] === 0 : Math.abs(ids[l] - ids[l - 1]) === 1 && linkClosed(o, Math.max(ids[l], ids[l - 1])));
  return [b, b + 1].some((l) => l < o.length && linkClosed(o2, l) && !before(l));
}
/** Quell'uccello può volare (c'è almeno un posto dove scendere)? */
export const canVoloAnimal = (state: MoveCtx, pos: number): boolean => voloMoves(state, pos).length > 0;

// ───────────────────────────── Balzo ─────────────────────────────

/** Modalità «Balzo» (gioco ufficiale): vedi `SleepState.balzo`. */
export const withBalzo = (g: IState): IState => ({ ...g, sleep: { ...g.sleep!, balzo: true, jumped: [] } });
export const isBalzoMove = (m: IMove): boolean => m.steps === -6;
/** L'animale in `pos` ha già balzato in questa Luna (quindi è bloccato: nessun Balzo lo sposta più)? */
export const hasJumped = (state: Pick<IState, 'sleep'>, pos: number): boolean => !!state.sleep?.jumped?.includes(animalAt(state, pos));
/** Si può balzare adesso? Dopo l'apertura, anche mentre una testa dorme o è arrabbiata (come il Volo). */
export function canBalzo(state: Pick<IState, 'over' | 'sleep'>): boolean {
  return !!state.sleep?.balzo && !state.over && !inOpening(state);
}
/** Dove arriva il Balzo dell'animale in `i` verso il basso (`d` = −1) o verso l'alto (+1): la prima testa libera, scavalcando gli animali bloccati (−1 = nessuna). */
export function balzoTarget(state: Pick<IState, 'o' | 'sleep'>, i: number, d: -1 | 1): number {
  let j = i + d;
  while (j >= 0 && j < state.o.length && !isBirdAt(state, j) && hasJumped(state, j)) j += d;
  return j >= 0 && j < state.o.length ? j : -1;
}
/** Il totem dopo lo scambio delle teste in `a` e `b` (le teste in mezzo restano ferme): `ids[k]` = posizione di prima della testa che finisce in k. */
export function balzoSwap(o: readonly number[], a: number, b: number): { o: number[]; ids: number[] } {
  const ids = o.map((_, k) => (k === a ? b : k === b ? a : k));
  return { o: ids.map((k) => o[k]), ids };
}
/**
 * I Balzi (tutti, o solo quelli dell'animale in `pos`): un animale di terra sveglio, non allineato, che non ha ancora balzato in questa Luna,
 * si scambia con la prima testa libera sopra o sotto (scavalcando gli animali bloccati); con la Rabbia non può chiudere un collegamento della
 * testa arrabbiata.
 */
export function balzoMoves(state: MoveCtx, pos?: number): IMove[] {
  const out: IMove[] = [];
  if (!canBalzo(state)) return out;
  const o = state.o;
  const angry = angrySet(state);
  const free = !!state.sleep?.libera;
  for (let i = 0; i < o.length; i++) {
    if ((pos !== undefined && i !== pos) || i === state.sleep!.sleeper || isBirdAt(state, i) || hasJumped(state, i) || (!free && isAlignedAt(o, i))) continue;
    for (const d of [-1, 1] as const) {
      const j = balzoTarget(state, i, d);
      if (j < 0) continue;
      const { o: o2, ids } = balzoSwap(o, i, j);
      if (angry.some((an) => shiftClosesAngry(o, o2, ids, an))) continue;
      out.push({ pos: i, steps: -6, to: j });
    }
  }
  return out;
}
/** Quell'animale può balzare adesso? */
export const canBalzoAnimal = (state: MoveCtx, pos: number): boolean => balzoMoves(state, pos).length > 0;
/** Perché l'animale in `pos` non può balzare adesso. */
export type BalzoWhy = 'bird' | 'jumped' | 'sleeper' | 'aligned' | 'noSpot' | 'rage';
export function whyCannotBalzo(state: MoveCtx, pos: number): BalzoWhy {
  if (isBirdAt(state, pos)) return 'bird';
  if (hasJumped(state, pos)) return 'jumped';
  if (pos === state.sleep?.sleeper) return 'sleeper';
  if (!state.sleep?.libera && isAlignedAt(state.o, pos)) return 'aligned';
  return balzoTarget(state, pos, -1) < 0 && balzoTarget(state, pos, 1) < 0 ? 'noSpot' : 'rage';
}

// ───────────────────────────── Azioni degli effetti ─────────────────────────────

function sleepActions(state: MoveCtx): IMove[] {
  const out: IMove[] = [];
  if (canSleep(state)) for (let i = 0; i < state.o.length; i++) if (canSleepAnimal(state, i)) out.push({ pos: i, steps: 0 });
  if (canRage(state)) {
    for (let i = 0; i < state.o.length; i++) {
      if (!canRageAnimal(state, i)) continue;
      // versione torneo 2: la rabbia colpisce la testa e un vicino a scelta
      if (state.sleep?.v2) for (const to of ragePartners(state, i)) out.push({ pos: i, steps: -1, to });
      else out.push({ pos: i, steps: -1 });
    }
  }
  out.push(...fearMoves(state));
  return out;
}
/** Il divieto del Fuoco per ultimo vale adesso? (Vale se lascia almeno un'altra mossa: altrimenti tutte tornano permesse.) */
function fireRuleBinds(state: MoveCtx): boolean {
  return !!state.sleep?.fireLast && rotationMoves(state, true).length + sleepActions(state).length > 0;
}

/** Massimo di scatti del gruppo che contiene `pos` in questo momento (prima mossa: un solo scatto). */
export function sleepMaxSteps(state: MoveCtx, pos: number): number {
  if (inOpening(state)) return openingMoves(state).reduce((b, m) => (m.pos === pos && m.steps > b ? m.steps : b), 0);
  const g = sleepGroupInfo(state.o, sleeperOf(state), pos);
  if (g && state.sleep?.v2) return rotationMoves(state, false).reduce((b, m) => (m.pos === g.lo && m.steps > b ? m.steps : b), 0);
  if (!g) return 0;
  if (state.sleep?.rage || state.sleep?.hot !== undefined) {
    // con la Rabbia l'elenco delle rotazioni legali è ristretto: il massimo è quello delle mosse legali di quel gruppo
    let best = 0;
    for (const m of rotationMoves(state, fireRuleBinds(state))) if (m.pos === g.lo && m.steps > best) best = m.steps;
    return best;
  }
  const max = fireRuleBinds(state) ? fireCap(state.o, g) : g.max;
  return state.turn === 0 ? Math.min(max, firstMoveSteps(state.o.length)) : max;
}

/** Con il Fuoco per ultimo: il gruppo che contiene `pos` si fermerebbe sul Fuoco ma non può (gli manca solo quello scatto)? */
export function fireBlocked(state: MoveCtx, pos: number): boolean {
  const g = sleepGroupInfo(state.o, sleeperOf(state), pos);
  return !!g && fireRuleBinds(state) && fireCap(state.o, g) < g.max;
}

/** Collari dorati da disegnare: solo tra blocchi svegli adiacenti (chi dorme non ha legami visibili). */
export function sleepLocked(o: readonly number[], sleeper: number): boolean[] {
  return o.map((v, i) => i !== sleeper && (i === 0 ? v === 0 : i - 1 !== sleeper && v === o[i - 1]));
}

/** Può addormentare un animale adesso chi sta per muovere? (Poi non ogni animale: vedi `canSleepAnimal`.) */
export function canSleep(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s && !s.spezza && !state.over && state.turn > 0 && hasEffect(state) && s.sleeper < 0 && (s.angry ?? -1) < 0;
}
/** Ha ancora il Sonno (o, con i gettoni, almeno un gettone e l'apertura è finita)? */
function hasEffect(state: Pick<IState, 'current' | 'over' | 'sleep'>, rage = false): boolean {
  const s = state.sleep!;
  if (s.tok) return s.tok[state.current] > 0 && !inOpening(state);
  return rage ? !s.rageUsed![state.current] : !s.used[state.current];
}

/** Variante Rabbia: può far arrabbiare un animale adesso chi sta per muovere? (Una volta per giocatore; mai alla prima mossa; solo se non c'è già un sonno o una rabbia.) */
export function canRage(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.rage && !state.over && state.turn > 0 && hasEffect(state, true) && s.sleeper < 0 && (s.angry ?? -1) < 0;
}
/** Può far arrabbiare proprio quell'animale? Ogni animale riceve un solo effetto (sonno o rabbia) per partita, da chiunque. */
/**
 * La Rabbia non si può usare su un animale se, ruotando di uno scatto, finirebbe allineato in qualsiasi modo: con la testa sotto, con quella sopra o con il Fuoco.
 * Vale per tutte le teste, allineate o no. Un animale allineato (con un vicino o, la base, con il Fuoco: il Fuoco è un allineamento come gli altri) si stacca davvero di uno scatto.
 */
export function detachAligns(o: readonly number[], i: number, wall = -1): boolean {
  const v = mod6(o[i] + 1);
  return (i > 0 && i - 1 !== wall && o[i - 1] === v) || (i < o.length - 1 && i + 1 !== wall && o[i + 1] === v) || (i === 0 && v === 0);
}
/**
 * Versione torneo 2, Rabbia: le due teste arrabbiate ruotano **entrambe di uno scatto** (come un blocco solo: se erano allineate fra loro restano allineate, ma si staccano
 * da quelle vicine e dal Fuoco). Non si può se, ruotando, il blocco si allineerebbe con una testa vicina o con il Fuoco; in Caos le due teste devono avere ancora uno scatto di giro.
 * Restituisce gli orientamenti dopo la rotazione, o null se non si può.
 */
export function rageRotation(state: Pick<IState, 'o' | 'sleep'>, pos: number, partner: number): number[] | null {
  const o = state.o;
  const o2 = o.map((v, i) => (i === pos || i === partner ? mod6(v + 1) : v));
  const lo = Math.min(pos, partner);
  const hi = Math.max(pos, partner);
  if ((lo > 0 && o2[lo - 1] === o2[lo]) || (hi < o.length - 1 && o2[hi + 1] === o2[hi]) || (lo === 0 && o2[0] === 0)) return null;
  const open = state.sleep?.open;
  if (open && open.some((u) => u === 0) && [pos, partner].some((q) => open[animalAt(state, q)] >= OPEN_MAX)) return null;
  return o2;
}
/** Versione torneo 2: i vicini (sopra e sotto) con cui la testa `pos` può arrabbiarsi: nessun effetto già ricevuto e rotazione di coppia permessa (vedi `rageRotation`). */
export function ragePartners(state: Pick<IState, 'o' | 'sleep'>, pos: number): number[] {
  const sl = state.sleep;
  if (!sl?.v2) return [];
  return [pos - 1, pos + 1].filter((q) => q >= 0 && q < state.o.length && !sl.slept.includes(q) && rageRotation(state, pos, q) !== null);
}
export function canRageAnimal(state: Pick<IState, 'o' | 'turn' | 'current' | 'over' | 'sleep'>, pos: number): boolean {
  if (!canRage(state) || state.sleep!.slept.includes(pos)) return false;
  if (state.sleep!.v2) return ragePartners(state, pos).length > 0;
  if (detachAligns(state.o, pos)) return false;
  // in apertura una testa allineata si stacca di uno scatto: non può farlo se ha già fatto il giro massimo
  return !(inOpening(state) && isAlignedAt(state.o, pos) && openTurns(state, pos) >= OPEN_MAX);
}
/** La testa `i` è allineata con un vicino o (la base) con il Fuoco? */
const isAlignedAt = (o: readonly number[], i: number, wall = -1): boolean => (i > 0 && i - 1 !== wall && o[i - 1] === o[i]) || (i < o.length - 1 && i + 1 !== wall && o[i + 1] === o[i]) || (i === 0 && o[0] === 0);

/** Può addormentare proprio quell'animale? Ogni animale si addormenta una sola volta per partita, da chiunque. */
export function canSleepAnimal(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>, pos: number): boolean {
  return canSleep(state) && !state.sleep!.slept.includes(pos);
}

export function sleepMoves(state: MoveCtx): IMove[] {
  return [...rotationMoves(state, fireRuleBinds(state)), ...splitMoves(state), ...sleepActions(state), ...voloMoves(state), ...balzoMoves(state)];
}

function rotated(o: readonly number[], members: readonly number[], steps: number): number[] {
  const r = [...o];
  for (const j of members) r[j] = mod6(r[j] + steps);
  return r;
}
const allZero = (o: readonly number[]) => o.every((x) => x === 0);

/**
 * Applica una mossa. Nella variante «Tre giri» un giro vinto non chiude la partita (finché nessuno ha 2 punti): il totem torna allineato
 * al Fuoco, riparte l'apertura e il giro successivo lo inizia `roundStarter`.
 */
export function applySleepMove(state: IState, m: IMove): IState {
  let next = applySleepMoveCore(state, m);
  if (state.sleep?.rounds && (m.steps > 0 || isSplitMove(m)) && !next.over) next = withGlueEffects(state, next, m);
  return next.over && next.sleep?.rounds ? afterRound(next) : next;
}

/**
 * Tre giri: gli effetti degli allineamenti (onda di luce sul giunto, Fuoco) partono per ogni collegamento che compare ai bordi del gruppo
 * mosso, come i collari. Così valgono anche per la mossa che chiude l'apertura (prima nessun effetto) e per l'allineamento con un animale
 * che dormiva e si sveglia dopo la mossa.
 */
function withGlueEffects(state: IState, next: IState, m: IMove): IState {
  const g = inOpening(state) ? { lo: m.pos, hi: m.pos } : isSplitMove(m) ? splitInfo(state, m.pos) : sleepGroupInfo(state.o, state.sleep!.sleeper, m.pos);
  if (!g) return next;
  const lb = stateLocks(state);
  const la = stateLocks(next);
  const gluedBelow = la[g.lo] && !lb[g.lo];
  const gluedAbove = g.hi < la.length - 1 && la[g.hi + 1] && !lb[g.hi + 1];
  const last = next.log[next.log.length - 1];
  if (last.gluedBelow === gluedBelow && last.gluedAbove === gluedAbove) return next;
  return { ...next, log: [...next.log.slice(0, -1), { ...last, gluedBelow, gluedAbove }] };
}

/** Tre giri: chi inizia il giro successivo, dato chi ha vinto quello appena finito. Misure: vedi `docs/versioni.md` («Tre giri»). */
export const roundStarter = (winner: 0 | 1): 0 | 1 => (labOpts.winnerStarts ? winner : winner === 0 ? 1 : 0);

function afterRound(next: IState): IState {
  const sl = next.sleep!;
  const w = next.winner as 0 | 1;
  const pts: [number, number] = w === 0 ? [sl.rounds!.pts[0] + 1, sl.rounds!.pts[1]] : [sl.rounds!.pts[0], sl.rounds!.pts[1] + 1];
  const last = next.log[next.log.length - 1];
  // gettoni: allo spareggio (1-1) un gettone in più a testa, fino al massimo iniziale
  const refill = !!sl.tok && pts[0] === 1 && pts[1] === 1 && (sl.rounds!.target ?? 2) === 2;
  const tok: [number, number] | undefined = sl.tok && (refill ? [Math.min(TOKENS, sl.tok[0] + TIEBREAK_REFILL), Math.min(TOKENS, sl.tok[1] + TIEBREAK_REFILL)] : sl.tok);
  const log = [...next.log.slice(0, -1), { ...last, lapWin: w, lapPts: pts, ...(refill ? { lapRefill: true } : {}) }];
  if (pts[w] >= (sl.rounds!.target ?? 2)) return { ...next, log, sleep: { ...sl, rounds: { ...sl.rounds!, pts } } };
  const starter = roundStarter(w);
  return {
    o: next.o.map(() => 0),
    current: starter,
    turn: next.turn,
    over: false,
    winner: -1,
    log,
    sleep: { ...sl, rounds: { ...sl.rounds!, pts, lap: sl.rounds!.lap + 1 }, open: next.o.map(() => 0), ...(sl.volo ? { perm: next.o.map((_, i) => i) } : {}), ...(sl.balzo ? { jumped: [] } : {}), sleeper: -1, left: 0, slept: [], fx: [], ...(sl.rage ? { angry: -1 } : {}), ...(sl.spezza ? { seals: [], hot: undefined } : {}), ...(tok ? { tok, tokG: tok } : {}) },
  };
}

function applySleepMoveCore(state: IState, m: IMove): IState {
  if (isPassMove(m)) return passTurn(state);
  // la testa impaurita (versione torneo 2) resta bloccata solo per la mossa dell'avversario: dopo ogni mossa si sblocca
  const sl = state.sleep?.frightened?.length ? { ...state.sleep, frightened: undefined } : state.sleep;
  if (!sl) throw new Error('Partita senza Sonno');
  if (state.over) throw new Error('Partita finita');
  const me = state.current;
  const other: 0 | 1 = me === 0 ? 1 : 0;
  const finish = (next0: IState): IState => {
    const next = next0;
    if (next.over || sleepMoves(next).length > 0) return next;
    if ((next.sleep!.angry ?? -1) >= 0) {
      // Rabbia: ogni rotazione dell'avversario allineerebbe l'animale arrabbiato, quindi non ha mosse legali e perde
      const stuck = next.current;
      const last = next.log[next.log.length - 1];
      return { ...next, over: true, winner: me, current: me, log: [...next.log.slice(0, -1), { ...last, stuck }] };
    }
    // chi dovrebbe muovere non ha mosse: salta il turno (l'animale che dorme si sveglia) e muove ancora chi ha appena mosso
    const skipper = next.current;
    const last = next.log[next.log.length - 1];
    const passed0: IState = {
      ...next,
      current: me,
      turn: next.turn + 1,
      sleep: { ...next.sleep!, hot: undefined, sleeper: -1, left: 0, ...(next.sleep!.rage ? { angry: -1 } : {}), ...(next.sleep!.v2 ? { angryAll: undefined, frightened: undefined } : {}) },
      log: [...next.log.slice(0, -1), { ...last, skipped: skipper }],
    };
    const passed = passed0;
    // (non può succedere che non abbia mosse nemmeno chi ha appena mosso: con tutti svegli e il totem non finito c'è sempre una rotazione)
    return sleepMoves(passed).length > 0 ? passed : { ...passed, over: true, winner: me };
  };
  if (m.steps === -2) {
    // Paura: la testa si sposta in verticale (mantiene l'orientamento), le altre scivolano; riceve un effetto e l'effetto finisce subito
    if (m.to === undefined || !fearMoves(state, m.pos).some((x) => x.to === m.to)) throw new Error(`Paura non permessa: ${JSON.stringify(m)}`);
    const { o, ids } = fearShift(state.o, m.pos, m.to);
    const perm0 = sl.perm ?? state.o.map((_, i) => i);
    const fearUsed: [boolean, boolean] = me === 0 ? [true, sl.fearUsed![1]] : [sl.fearUsed![0], true];
    return finish({
      ...state,
      o,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, fearUsed, perm: ids.map((k) => perm0[k]), slept: [...sl.slept.map((p) => ids.indexOf(p)), m.to], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'f'], ...(sl.v2 ? { frightened: [{ pos: m.to, owner: me }] } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -2, to: m.to }, gluedBelow: false, gluedAbove: false, fear: { animal: perm0[m.pos], from: m.pos, to: m.to } }],
    });
  }
  if (isVoloMove(m)) {
    // Volo: l'uccello scende (mantiene l'orientamento), le teste in mezzo salgono di un posto; le Magie ricevute restano alla testa
    if (m.to === undefined || !voloMoves(state, m.pos).some((x) => x.to === m.to)) throw new Error(`Volo non permesso: ${JSON.stringify(m)}`);
    const { o, ids } = fearShift(state.o, m.pos, m.to);
    const perm0 = sl.perm ?? state.o.map((_, i) => i);
    // il Sonno dura la mossa dell'avversario: anche un volo lo fa finire (la testa che dormiva, se scivolata, resta sveglia dov'è)
    const left = sl.sleeper >= 0 ? sl.left - 1 : 0;
    return finish({
      ...state,
      o,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, perm: ids.map((k) => perm0[k]), slept: sl.slept.map((p) => ids.indexOf(p)), sleeper: left > 0 ? ids.indexOf(sl.sleeper) : -1, left: Math.max(0, left), ...(sl.rage ? { angry: -1 } : {}), hot: undefined },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -4, to: m.to }, gluedBelow: false, gluedAbove: false, volo: { animal: perm0[m.pos], from: m.pos, to: m.to } }],
    });
  }
  if (isBalzoMove(m)) {
    // Balzo: l'animale di terra si scambia con la testa di destinazione (orientamenti compresi); chi sta in mezzo resta fermo; le Magie
    // ricevute restano alla testa; l'animale che balza resta bloccato per il resto della Luna
    if (m.to === undefined || !balzoMoves(state, m.pos).some((x) => x.to === m.to)) throw new Error(`Balzo non permesso: ${JSON.stringify(m)}`);
    const { o, ids } = balzoSwap(state.o, m.pos, m.to);
    const perm0 = sl.perm ?? state.o.map((_, i) => i);
    // come per il Volo: il Sonno dura la mossa dell'avversario, e anche un Balzo lo fa finire
    const left = sl.sleeper >= 0 ? sl.left - 1 : 0;
    return finish({
      ...state,
      o,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, perm: ids.map((k) => perm0[k]), slept: sl.slept.map((p) => ids.indexOf(p)), sleeper: left > 0 ? ids.indexOf(sl.sleeper) : -1, left: Math.max(0, left), ...(sl.rage ? { angry: -1 } : {}), hot: undefined, jumped: [...(sl.jumped ?? []), perm0[m.pos]] },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -6, to: m.to }, gluedBelow: false, gluedAbove: false, balzo: { animal: perm0[m.pos], from: m.pos, to: m.to, with: perm0[m.to] } }],
    });
  }
  if (m.steps === -1) {
    if (m.pos < 0 || m.pos >= state.o.length || !canRageAnimal(state, m.pos)) throw new Error(`Rabbia non permessa: ${JSON.stringify(m)}`);
    const rageUsed: [boolean, boolean] = me === 0 ? [true, sl.rageUsed![1]] : [sl.rageUsed![0], true];
    const fxList = sl.fx ?? sl.slept.map(() => 'z' as const);
    if (sl.v2) {
      // versione torneo 2: si arrabbiano la testa e un vicino a scelta (`to`); i due non possono chiudere collegamenti nella mossa dell'avversario
      const partner = m.to;
      if (partner === undefined || !ragePartners(state, m.pos).includes(partner)) throw new Error(`Rabbia non permessa: ${JSON.stringify(m)}`);
      // le due teste ruotano di uno scatto (si staccano da quelle vicine e dal Fuoco); in Caos lo scatto conta nel giro di ciascuna
      const o = rageRotation(state, m.pos, partner)!;
      const open = inOpening(state) ? sl.open!.map((u, a) => (a === animalAt(state, m.pos) || a === animalAt(state, partner) ? u + 1 : u)) : sl.open;
      return finish({
        ...state,
        o,
        current: other,
        turn: state.turn + 1,
        sleep: { ...sl, angry: m.pos, angryAll: [m.pos, partner], rageUsed, slept: [...sl.slept, m.pos, partner], fx: [...fxList, 'r', 'r'], ...(open ? { open } : {}) },
        log: [...state.log, { player: me, move: { pos: m.pos, steps: -1, to: partner }, gluedBelow: false, gluedAbove: false, rage: m.pos, rageWith: partner, detached: true }],
      });
    }
    // allineato con un vicino o con il Fuoco (la base a 0): il Fuoco è un allineamento come gli altri, e si stacca subito di uno scatto
    const glued = isAlignedAt(state.o, m.pos);
    const o = glued ? state.o.map((v, i) => (i === m.pos ? mod6(v + 1) : v)) : [...state.o];
    // in apertura lo scatto di stacco conta nel giro della testa
    const open = glued && inOpening(state) ? sl.open!.map((u, a) => (a === animalAt(state, m.pos) ? u + 1 : u)) : sl.open;
    return finish({
      ...state,
      o,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, angry: m.pos, rageUsed, slept: [...sl.slept, m.pos], fx: [...fxList, 'r'], ...(open ? { open } : {}), ...(sl.tok ? { tok: spendTok(sl.tok, me) } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -1 }, gluedBelow: false, gluedAbove: false, rage: m.pos, detached: glued }],
    });
  }
  if (m.steps === 0) {
    if (m.pos < 0 || m.pos >= state.o.length || !canSleepAnimal(state, m.pos)) throw new Error(`Sonno non permesso: ${JSON.stringify(m)}`);
    const used: [boolean, boolean] = me === 0 ? [true, sl.used[1]] : [sl.used[0], true];
    return finish({
      ...state,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, sleeper: m.pos, left: 1, used, slept: [...sl.slept, m.pos], ...(sl.rage ? { fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'z' as const] } : {}), ...(sl.tok ? { tok: spendTok(sl.tok, me) } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: 0 }, gluedBelow: false, gluedAbove: false, sleep: m.pos }],
    });
  }
  if (isSplitMove(m)) {
    // Spezza: la testa `pos` e quelle incollate sopra girano di `to` scatti; il giunto sotto `pos` riceve il sigillo
    const sp = splitInfo(state, m.pos);
    const k = m.to ?? 0;
    if (!sp || !Number.isInteger(k) || k < 1 || k > sp.max) throw new Error(`Spezza non permessa: ${JSON.stringify(m)}`);
    const o = rotated(state.o, sp.members, k);
    const done = allZero(o);
    const gluedAbove = sp.hi < state.o.length - 1 && o[sp.hi] === o[sp.hi + 1];
    return finish({
      o,
      current: done ? me : other,
      turn: state.turn + 1,
      over: done,
      winner: done ? me : -1,
      sleep: { ...sl, seals: [...(sl.seals ?? []), m.pos], hot: m.pos },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -3, to: k }, gluedBelow: false, gluedAbove, split: m.pos }],
    });
  }
  if (inOpening(state)) {
    // Apertura (variante da torneo): una testa ruota da sola, senza oltrepassare il Fuoco; nessun Makoka finché tutte non hanno lasciato il Fuoco
    if (!openingMoves(state).some((x) => x.pos === m.pos && x.steps === m.steps)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
    const animal = animalAt(state, m.pos);
    const left0 = sl.sleeper >= 0 ? sl.left - 1 : 0;
    return finish({
      o: rotated(state.o, [m.pos], m.steps),
      current: other,
      turn: state.turn + 1,
      over: false,
      winner: -1,
      sleep: { ...sl, hot: undefined, open: sl.open!.map((u, a) => (a === animal ? u + m.steps : u)), sleeper: left0 > 0 ? sl.sleeper : -1, left: Math.max(0, left0), ...(sl.rage ? { angry: -1 } : {}), ...(sl.v2 ? { angryAll: undefined } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: m.steps }, gluedBelow: false, gluedAbove: false }],
    });
  }
  const g = sleepGroupInfo(state.o, sl.sleeper, m.pos);
  if (!g || g.anchored || m.steps < 1 || m.steps > sleepMaxSteps(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  const o = rotated(state.o, g.members, m.steps);
  const done = allZero(o);
  // se alla mossa un animale dormiva e tutto si allinea, il totem si completa al suo risveglio: vince chi l'ha addormentato (l'avversario di chi muove)
  const wakeWin = done && sl.sleeper >= 0;
  const nowOrient = o[g.lo];
  // allineamento solo con il vicino fisicamente adiacente (l'animale che dorme è un muro)
  const gluedBelow = g.belowIdx !== -2 && g.belowIdx === g.lo - 1 && nowOrient === (g.belowIdx < 0 ? 0 : o[g.belowIdx]);
  const gluedAbove = g.aboveIdx >= 0 && g.aboveIdx === g.hi + 1 && nowOrient === o[g.aboveIdx];
  // il gruppo che ruota era incollato all'animale che dorme (adiacente e uguale): ruotando lo lascia indietro, il legame si spezza
  const sI = sl.sleeper;
  const broke = sI >= 0 && ((sI === g.lo - 1 && state.o[sI] === state.o[g.lo]) || (sI === g.hi + 1 && state.o[sI] === state.o[g.hi])) ? sI : undefined;
  const left = sl.sleeper >= 0 ? sl.left - 1 : 0;
  const next: IState = {
    o,
    current: done && !wakeWin ? me : other,
    turn: state.turn + 1,
    over: done,
    winner: done ? (wakeWin ? other : me) : -1,
    sleep: { ...sl, sleeper: left > 0 ? sl.sleeper : -1, left: Math.max(0, left), ...(sl.rage ? { angry: -1 } : {}), ...(sl.v2 ? { angryAll: undefined } : {}), hot: undefined },
    log: [...state.log, { player: me, move: { pos: g.lo, steps: m.steps }, gluedBelow, gluedAbove, ...(broke !== undefined ? { broke } : {}), ...(wakeWin ? { wakeWin: true } : {}) }],
  };
  return finish(next);
}

// ───────────────────────────── Solutore e bot ─────────────────────────────

/** Stato compatto per la ricerca: orientamenti, animale che dorme (−1), chi muove ha già usato il sonno, chi non muove lo ha usato. */
interface St {
  o: number[];
  sl: number;
  uM: 0 | 1;
  uO: 0 | 1;
  /** Animali già addormentati o arrabbiati (maschera di posizioni): ognuno riceve un solo effetto. */
  sm: number;
  /** 1 = «Il Fuoco per ultimo». */
  fl: 0 | 1;
  /** Variante Rabbia: 1 = attiva; animale arrabbiato (−1 nessuno); chi muove / chi non muove ha già usato la rabbia. */
  rg: 0 | 1;
  an: number;
  rM: 0 | 1;
  rO: 0 | 1;
  /** Variante Paura: 1 = attiva; chi muove / chi non muove l'ha già usata. */
  fe: 0 | 1;
  fM: 0 | 1;
  fO: 0 | 1;
  /** Versione torneo 2: 1 = attiva; seconda testa arrabbiata (−1 nessuna, assente = nessuna); testa bloccata dalla Paura (−1 nessuna, assente = nessuna). */
  v2?: 1;
  an2?: number;
  fz?: number;
  /** Mossa che allinea tutto mentre un animale dorme: il totem si completa al suo risveglio, quindi vince chi l'ha addormentato (chi ha mosso perde). */
  lw?: 0 | 1;
  /** Tre giri con i gettoni: 1 = attivi (Sonno o Rabbia costano un gettone; `uM`/`rM` non contano); gettoni di chi muove / di chi non muove. */
  tk?: 1;
  kM?: number;
  kO?: number;
  /** Volo (dopo l'apertura): maschera delle posizioni degli uccelli (assente = niente Volo). */
  bd?: number;
}
/** I gettoni passano all'altro giocatore a ogni mossa; chi ha appena usato un effetto ne spende uno (`spend`). */
const TK = (st: St, spend = 0): { tk?: 1; kM?: number; kO?: number } => (st.tk ? { tk: 1, kM: st.kO!, kO: st.kM! - spend } : {});

/** Il flag della versione torneo 2 si porta dietro in ogni stato successivo. */
const V2F = (st: St): { v2?: 1 } => (st.v2 ? { v2: 1 as const } : {});
/** Il Volo si porta dietro la posizione degli uccelli (che cambia solo con un volo). */
const BD = (st: St): { bd?: number } => (st.bd !== undefined ? { bd: st.bd } : {});

/** Gruppi che si muovono (lo..hi, scatti massimi) senza costruire oggetti: serve alla ricerca. Stesse regole di `awakeGroups`. */
function eachMovable(o: readonly number[], sl: number, cb: (lo: number, hi: number, max: number) => void) {
  const n = o.length;
  const scan = (a: number, b: number, fromBase: boolean) => {
    for (let lo = a; lo < b; ) {
      const v = o[lo];
      let hi = lo;
      while (hi + 1 < b && o[hi + 1] === v) hi++;
      if (!(fromBase && lo === 0 && v === 0)) {
        const below = lo === a && !fromBase ? 99 : mod6((lo === 0 ? 0 : o[lo - 1]) - v);
        const above = hi < b - 1 ? mod6(o[hi + 1] - v) : 99;
        const max = Math.min(below, above, 5);
        if (max > 0) cb(lo, hi, max);
      }
      lo = hi + 1;
    }
  };
  scan(0, sl >= 0 ? sl : n, true);
  if (sl >= 0 && sl < n - 1) scan(sl + 1, n, false);
}

function succ(st: St, canSleepNow: boolean, cb: (n: St, isSleep: boolean, mv: IMove) => void) {
  const canSleepHere = canSleepNow && (st.tk ? st.kM! > 0 : !st.uM) && st.sl < 0 && st.an < 0;
  const canRageHere = canSleepNow && st.rg === 1 && (st.tk ? st.kM! > 0 : !st.rM) && st.sl < 0 && st.an < 0;
  // Fuoco per ultimo: le rotazioni che portano la base sul Fuoco senza fare Makoka si tengono da parte (permesse solo se non c'è altro)
  const held: { n: St; mv: IMove }[] = [];
  let any = false;
  eachMovable(st.o, st.sl, (lo, hi, max) => {
    if ((st.fz ?? -1) >= lo && st.fz! <= hi) return; // un gruppo con la testa bloccata dalla Paura non gira (versione torneo 2)
    for (let s = 1; s <= max; s++) {
      const r = st.o.slice();
      for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s);
      const n: St = { o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm, fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: st.fe, fM: st.fO, fO: st.fM, ...V2F(st), ...TK(st), ...BD(st) };
      if (st.sl >= 0 && allZero(r)) n.lw = 1;
      if (st.fl && lo === 0 && r[0] === 0 && !allZero(r)) held.push({ n, mv: { pos: lo, steps: s } });
      else if (st.an >= 0 && (closesAngryLink(st.o, r, st.an) || ((st.an2 ?? -1) >= 0 && closesAngryLink(st.o, r, st.an2!)))) continue; // Rabbia: nessuna eccezione, la mossa non è legale
      else { any = true; cb(n, false, { pos: lo, steps: s }); }
    }
  });
  if (canSleepHere) for (let i = 0; i < st.o.length; i++) if (!(st.sm & (1 << i))) { any = true; cb({ o: st.o, sl: i, uM: st.uO, uO: 1, sm: st.sm | (1 << i), fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: st.fe, fM: st.fO, fO: st.fM, ...V2F(st), ...TK(st, 1), ...BD(st) }, true, { pos: i, steps: 0 }); }
  if (canRageHere && st.v2) {
    // versione torneo 2: la testa e un vicino ruotano insieme di uno scatto
    const n = st.o.length;
    for (let i = 0; i < n; i++) {
      if (st.sm & (1 << i)) continue;
      for (const p of [i - 1, i + 1]) {
        if (p < 0 || p >= n || (st.sm & (1 << p))) continue;
        const r = st.o.map((v, k) => (k === i || k === p ? mod6(v + 1) : v));
        const lo = Math.min(i, p);
        const hi = Math.max(i, p);
        if ((lo > 0 && r[lo - 1] === r[lo]) || (hi < n - 1 && r[hi + 1] === r[hi]) || (lo === 0 && r[0] === 0)) continue;
        any = true;
        cb({ o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm | (1 << i) | (1 << p), fl: st.fl, rg: 1, an: i, an2: p, rM: st.rO, rO: 1, fe: st.fe, fM: st.fO, fO: st.fM, v2: 1, ...BD(st) }, true, { pos: i, steps: -1, to: p });
      }
    }
  } else if (canRageHere) for (let i = 0; i < st.o.length; i++) if (!(st.sm & (1 << i)) && !detachAligns(st.o, i)) {
    any = true;
    const n = st.o.length;
    const glued = (i > 0 && st.o[i - 1] === st.o[i]) || (i < n - 1 && st.o[i + 1] === st.o[i]) || (i === 0 && st.o[0] === 0);
    const r = glued ? st.o.map((v, k) => (k === i ? mod6(v + 1) : v)) : st.o;
    cb({ o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm | (1 << i), fl: st.fl, rg: 1, an: i, rM: st.rO, rO: 1, fe: st.fe, fM: st.fO, fO: st.fM, ...V2F(st), ...TK(st, 1), ...BD(st) }, true, { pos: i, steps: -1 });
  }
  if (st.fe === 1 && !st.fM && st.sl < 0 && st.an < 0) {
    // Paura: una testa si sposta in verticale (senza mosse a vuoto), può rompere e creare allineamenti; porta con sé il suo segno di effetto
    const n = st.o.length;
    for (let i = 0; i < n; i++) {
      if (st.sm & (1 << i)) continue;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const { o: o2, ids } = fearShift(st.o, i, j);
        if (o2.every((v, k) => v === st.o[k])) continue;
        let sm2 = 1 << j;
        for (let p = 0; p < n; p++) if (st.sm & (1 << p)) sm2 |= 1 << ids.indexOf(p);
        any = true;
        cb({ o: o2, sl: -1, uM: st.uO, uO: st.uM, sm: sm2, fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: 1, fM: st.fO, fO: 1, ...V2F(st), ...(st.v2 ? { fz: j } : {}) }, true, { pos: i, steps: -2, to: j });
      }
    }
  }
  if (st.bd !== undefined) {
    // Volo: un uccello sveglio e non allineato scende in un posto più basso (non quello dell'altro uccello), le teste in mezzo salgono;
    // gli effetti ricevuti restano alle teste, il Sonno e la Rabbia finiscono con la mossa (come in `voloMoves`/`applySleepMove`)
    const n = st.o.length;
    for (let i = 0; i < n; i++) {
      if (!(st.bd & (1 << i)) || i === st.sl || isAlignedAt(st.o, i)) continue;
      for (let j = 0; j < i; j++) {
        if (st.bd & (1 << j)) continue;
        const { o: o2, ids } = fearShift(st.o, i, j);
        if (o2.every((v, k) => v === st.o[k])) continue;
        if ((st.an >= 0 && shiftClosesAngry(st.o, o2, ids, st.an)) || ((st.an2 ?? -1) >= 0 && shiftClosesAngry(st.o, o2, ids, st.an2!))) continue;
        let sm2 = 0;
        let bd2 = 0;
        for (let k = 0; k < n; k++) {
          if (st.sm & (1 << ids[k])) sm2 |= 1 << k;
          if (st.bd & (1 << ids[k])) bd2 |= 1 << k;
        }
        any = true;
        cb({ o: o2, sl: -1, uM: st.uO, uO: st.uM, sm: sm2, fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: st.fe, fM: st.fO, fO: st.fM, ...V2F(st), ...TK(st), bd: bd2 }, false, { pos: i, steps: -4, to: j });
      }
    }
  }
  if (!any) for (const h of held) cb(h.n, false, h.mv);
}
/** Dopo una mossa l'animale che dormiva si è già svegliato (dura una sola mossa), quindi sl = −1 tranne dopo un'attivazione. */

const keyOf = (st: St): number => {
  let c = 0;
  for (let i = st.o.length - 1; i >= 0; i--) c = c * 6 + st.o[i];
  // quando nessuno ha più il sonno (né la rabbia), quali animali hanno ricevuto un effetto non conta più: stesse posizioni, stessa chiave
  const done = st.tk ? !st.kM && !st.kO : st.uM && st.uO && (!st.rg || (st.rM && st.rO)) && (!st.fe || (st.fM && st.fO));
  const base = ((c * 7 + st.sl + 1) * 4 + (st.tk ? 0 : st.uM * 2 + st.uO)) * 64 + (done ? 0 : st.sm);
  const k = st.rg ? ((base * 7 + st.an + 1) * 4 + (st.tk ? 0 : st.rM * 2 + st.rO)) * 2 + 1 : base * 2;
  const k5 = k * 5 + (st.fe ? 1 + st.fM * 2 + st.fO : 0);
  if (st.tk) return (k5 * 16 + st.kM! * 4 + st.kO!) * 4 + 3; // con i gettoni (mai insieme alla versione torneo 2)
  return st.v2 ? ((k5 * 7 + (st.an2 ?? -1) + 1) * 7 + (st.fz ?? -1) + 1) * 2 + 1 : k5 * 2;
};
const memo0 = new Map<number, number>(); // plies·2 + (1 se chi muove vince)
/** Con il Volo una memoria per ogni posizione degli uccelli (la chiave numerica non ha spazio per altri bit). */
const memoV = new Map<number, Map<number, number>>();
const memoOf = <T,>(base: Map<number, T>, byBirds: Map<number, Map<number, T>>, st: St): Map<number, T> => {
  if (st.bd === undefined) return base;
  let m = byBirds.get(st.bd);
  if (!m) byBirds.set(st.bd, (m = new Map()));
  return m;
};

/**
 * Ha mosse chi muove in `st`? Senza generarle: può addormentare (se non l'ha già fatto e nessuno dorme), oppure sopra l'animale che dorme
 * c'è un gruppo libero, oppure c'è un blocco sveglio non a 0 (il suo gruppo non è ancorato al Fuoco, quindi ha almeno uno scatto).
 */
function hasMoves(st: St): boolean {
  if (st.an >= 0 || (st.fz ?? -1) >= 0) {
    // Rabbia in corso (o testa bloccata dalla Paura): possono mancare le mosse (ogni rotazione allineerebbe l'arrabbiato)
    let any = false;
    succ(st, true, () => { any = true; });
    return any;
  }
  if (st.sl < 0 && st.an < 0) {
    const free = st.sm !== (1 << st.o.length) - 1; // c'è ancora un animale che non ha ricevuto nessun effetto
    if (free && (st.tk ? st.kM! > 0 : !st.uM || (st.rg === 1 && !st.rM))) return true;
  }
  if (st.sl >= 0 && st.sl < st.o.length - 1) return true; // sopra chi dorme c'è un gruppo libero (senza Fuoco): ha sempre scatti
  for (let i = 0; i < st.o.length; i++) if (i !== st.sl && st.o[i] !== 0) return true;
  return false;
}
/** Se chi deve muovere in `n` non ha mosse salta il turno: l'animale che dormiva si sveglia e muove ancora chi ha appena mosso. */
const passed = (n: St): St => ({ o: n.o, sl: -1, uM: n.uO, uO: n.uM, sm: n.sm, fl: n.fl, rg: n.rg, an: -1, rM: n.rO, rO: n.rM, fe: n.fe, fM: n.fO, fO: n.fM, ...V2F(n), ...TK(n), ...BD(n) });

/** Esito (dal punto di vista di chi ha appena mosso e ha lasciato `n`) con il salto del turno incluso. */
/** Chi deve muovere in `n` non ha mosse a causa della Rabbia: perde (la partita finisce subito). */
const stuck = (n: St): boolean => n.an >= 0 && !allZero(n.o) && !hasMoves(n);
function after(n: St): { win: boolean; plies: number } {
  if (n.lw) return { win: false, plies: 1 };
  if (stuck(n)) return { win: true, plies: 1 };
  if (hasMoves(n) || allZero(n.o)) {
    const v = solveSt(n);
    return { win: (v & 1) === 0, plies: (v >> 1) + 1 };
  }
  const v = solveSt(passed(n));
  return { win: (v & 1) === 1, plies: (v >> 1) + 2 };
}

function solveSt(st: St): number {
  if (allZero(st.o)) return 0; // finito: perde chi deve muovere
  const k = (keyOf(st) * 8 + st.o.length) * 2 + st.fl;
  const memo = memoOf(memo0, memoV, st);
  const hit = memo.get(k);
  if (hit !== undefined) return hit;
  let bestWin = Infinity;
  let worstLoss = 0;
  succ(st, true, (n) => {
    const r = after(n);
    if (r.win) bestWin = Math.min(bestWin, r.plies);
    else worstLoss = Math.max(worstLoss, r.plies);
  });
  const r = bestWin < Infinity ? bestWin * 2 + 1 : worstLoss * 2;
  memo.set(k, r);
  return r;
}

function stOf(state: Pick<IState, 'o' | 'current' | 'sleep'>): St {
  const sl = state.sleep!;
  return { o: [...state.o], sl: sl.sleeper, uM: sl.used[state.current] ? 1 : 0, uO: sl.used[state.current === 0 ? 1 : 0] ? 1 : 0, sm: sl.slept.reduce((m, p) => m | (1 << p), 0), fl: sl.fireLast ? 1 : 0, rg: sl.rage ? 1 : 0, an: sl.angry ?? -1, rM: sl.rageUsed?.[state.current] ? 1 : 0, rO: sl.rageUsed?.[state.current === 0 ? 1 : 0] ? 1 : 0, fe: sl.fear ? 1 : 0, fM: sl.fearUsed?.[state.current] ? 1 : 0, fO: sl.fearUsed?.[state.current === 0 ? 1 : 0] ? 1 : 0, ...(sl.v2 ? { v2: 1 as const, an2: sl.angryAll?.find((q) => q !== sl.angry) ?? -1, fz: sl.frightened?.[0]?.pos ?? -1 } : {}), ...(sl.tok ? { tk: 1 as const, kM: sl.tok[state.current], kO: sl.tok[state.current === 0 ? 1 : 0] } : {}), ...(sl.volo && !inOpening({ sleep: sl, over: false }) ? { bd: birdMask(state) } : {}) };
}
/** Posizioni degli uccelli (gufo e aquila) come maschera. */
const birdMask = (state: Pick<IState, 'o' | 'sleep'>): number => state.o.reduce((m, _, i) => (isBirdAt(state, i) ? m | (1 << i) : m), 0);

/** Per il laboratorio: esito esatto e mezzi turni di gioco perfetto da questo stato (dal punto di vista di chi deve muovere). */
export function sleepSolve(state: Pick<IState, 'o' | 'current' | 'sleep'>): { win: boolean; plies: number } {
  const v = solveSt(stOf(state));
  return { win: (v & 1) === 1, plies: v >> 1 };
}

/** Chi deve muovere vince con gioco perfetto (Sonno compreso)? */
export function sleepMustWin(state: Pick<IState, 'o' | 'current' | 'sleep'>): boolean {
  return (solveSt(stOf(state)) & 1) === 1;
}

// Memoria delle ricerche a profondità limitata (sono funzioni pure dello stato e della profondità) e tetto di tempo: una ricerca che lo supera si interrompe.
const TIMEOUT = Symbol('timeout');
let deadline = Infinity;
let nodes = 0;
const tick = () => {
  if ((++nodes & 31) === 0 && Date.now() > deadline) throw TIMEOUT;
};
const fMemo0 = new Map<number, boolean>();
const lMemo0 = new Map<number, boolean>();
const fMemoV = new Map<number, Map<number, boolean>>();
const lMemoV = new Map<number, Map<number, boolean>>();
const memoKey = (st: St, depth: number) => ((keyOf(st) * 8 + st.o.length) * 2 + st.fl) * 32 + depth;
function forced(st: St, depth: number): boolean {
  if (allZero(st.o) || depth <= 0) return false;
  tick();
  const mk = memoKey(st, depth);
  const fMemo = memoOf(fMemo0, fMemoV, st);
  const hit = fMemo.get(mk);
  if (hit !== undefined) return hit;
  let w = false;
  succ(st, true, (n) => {
    if (!w && settles(n, depth)) w = true;
  });
  fMemo.set(mk, w);
  return w;
}
/** Dopo una mossa che lascia `n`: chi ha mosso forza la vittoria entro `depth` mezzi turni (la sua mossa compresa)? */
function settles(n: St, depth: number): boolean {
  if (n.lw) return false;
  if (allZero(n.o) || stuck(n)) return true;
  if (hasMoves(n)) return forcedLoss(n, depth - 1);
  return forced(passed(n), depth - 2); // l'altro salta il turno: muove ancora lui
}
function forcedLoss(st: St, depth: number): boolean {
  if (allZero(st.o)) return true;
  if (depth <= 0) return false;
  tick();
  const mk = memoKey(st, depth);
  const lMemo = memoOf(lMemo0, lMemoV, st);
  const hit = lMemo.get(mk);
  if (hit !== undefined) return hit;
  let any = false;
  let all = true;
  succ(st, true, (n) => {
    any = true;
    if (all && !leaves(n, depth)) all = false;
  });
  const r = any && all;
  lMemo.set(mk, r);
  return r;
}
/** La mossa che lascia `n` perde (per chi l'ha fatta) entro `depth` mezzi turni? */
function leaves(n: St, depth: number): boolean {
  if (n.lw) return true;
  if (allZero(n.o) || stuck(n)) return false;
  if (hasMoves(n)) return forced(n, depth - 1);
  return forcedLoss(passed(n), depth - 2);
}

/** Minimo numero di mezzi turni (entro `cap`) con cui l'avversario può forzare la vittoria dopo la mossa che lascia `n`; Infinity se non lo vede. */
function lossDistance(n: St, cap: number): number {
  for (let k = 1; k <= cap; k++) if (leaves(n, k + 1)) return k;
  return Infinity;
}

export const BOT_DEPTH = [1, 3, 5, 99] as const;
/** Con la Rabbia gli stati sono troppi per il solutore esatto nel browser: il Maestro cerca fino a questa profondità (mezzi turni). */
export const RAGE_MAESTRO_DEPTH = 9;

/** Mossa del bot «di base» (profondità fissa; con il Maestro esatto se non c'è la Rabbia). */
export function botSleepMoveBase(state: IState, level: number, rand: () => number): IMove {
  const all = rootMoves(state);
  const rots = all.filter((m) => m.steps > 0);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const st = stOf(state);
  let depth: number = BOT_DEPTH[Math.min(level, BOT_DEPTH.length - 1)];
  if (depth >= 99 && st.rg && state.o.length >= 5) depth = RAGE_MAESTRO_DEPTH;
  const next = nextList(st, all);
  const finishing = next.filter((x) => allZero(x.n.o) && !x.n.lw);
  if (finishing.length) return pick(finishing).m;
  if (depth >= 99) {
    const res = next.map((x) => after(x.n));
    const w = next.filter((_, i) => res[i].win);
    if (w.length) return pick(w).m;
    const best = Math.max(...res.map((r) => r.plies));
    return pick(keepEffects(next.filter((_, i) => res[i].plies === best))).m;
  }
  if (depth <= 1) {
    // a livello facile il sonno si usa di rado e a caso
    const sleepy = all.filter((m) => m.steps <= 0);
    if (sleepy.length && rots.length && rand() < 0.08) return pick(sleepy);
    return pick(rots.length ? rots : all);
  }
  const winning = next.filter((x) => settles(x.n, depth));
  if (winning.length) return pick(winning).m;
  const safe = next.filter((x) => !leaves(x.n, depth));
  if (safe.length) {
    // il sonno è una risorsa unica: a questi livelli lo si usa quando serve (vittoria forzata, o l'unica via per non perdere),
    // non a caso; ogni tanto, per varietà, anche senza un motivo preciso (Medio e Difficile molto di rado)
    const safeRots = safe.filter((x) => x.m.steps > 0);
    const sleepy = safe.filter((x) => x.m.steps <= 0);
    if (safeRots.length && sleepy.length && !rounds && rand() < 0.03) return pick(sleepy).m;
    return pick(safeRots.length ? safeRots : safe).m;
  }
  // nessuna mossa sembra salvarsi entro il suo orizzonte: ritarda la sconfitta quanto riesce a vedere (come nel Classico)
  const dist = next.map((x) => lossDistance(x.n, depth - 1));
  const far = Math.max(...dist);
  return pick(keepEffects(next.filter((_, i) => dist[i] === far))).m;
}

/** Stato successivo a una mossa (per la ricerca). */
/** Tutte le mosse legali con lo stato risultante, in un solo passaggio del generatore. */
function nextList(st: St, all: IMove[]): { m: IMove; n: St }[] {
  const key = (m: IMove) => `${m.pos},${m.steps},${m.to ?? ''}`;
  const map = new Map<string, St>();
  succ(st, true, (n, _s, mv) => {
    map.set(key(mv), n);
  });
  return all.map((m) => ({ m, n: map.get(key(m)) as St }));
}


/** Con la Rabbia: tempo massimo (ms) e profondità massima della ricerca del Maestro (gli altri livelli usano `botSleepMoveBase`). */
const RAGE_BUDGET_MS = [0, 0, 350, 5000] as const;
/** Tre giri (impostati da `botSleepMove`): `rounds` = partita a giri; `conserve` = perdere questo giro non chiude la partita. */
let conserve = false;
let rounds = false;
/** Tre giri con i gettoni: in questo giro il bot ha già speso la sua parte di gettoni (vedi `fxBudgetSpent`), quindi niente effetti. */
let fxCapped = false;
/** Le mosse che il bot considera: tutte, tranne gli effetti quando ha già speso la sua parte del giro (se resta almeno una rotazione). */
function rootMoves(state: IState): IMove[] {
  const all = sleepMoves(state);
  if (!fxCapped) return all;
  const rots = all.filter((m) => m.steps > 0);
  return rots.length ? rots : all;
}
/**
 * Tre giri con i gettoni: il bot (dal Medio in su) dosa gli effetti come un giocatore che pianifica. Nel giro spende al massimo i gettoni
 * di inizio giro divisi per i giri che pensa di dover ancora giocare, arrotondando per eccesso: 3 nel primo giro della Tre Lune; nel secondo
 * 2 se è in vantaggio, 1 se deve vincerlo per forza; 1 allo spareggio e nella Scintilla (tutti). Misure: rapporto 07, «bot che pianificano».
 */
export function fxBudgetSpent(state: Pick<IState, 'current' | 'sleep'>): boolean {
  const sl = state.sleep;
  const r = sl?.rounds;
  if (!sl?.tok || !r) return false;
  const me = state.current;
  const my = r.pts[me];
  const their = r.pts[me === 0 ? 1 : 0];
  const target = r.target ?? 2;
  const giri = target === 1 || (my === 1 && their === 1) ? 1 : r.lap === 1 ? 3 : my === 0 ? 1 : 2;
  const start = sl.tokG?.[me] ?? sl.tok[me];
  return start - sl.tok[me] >= Math.ceil(start / giri);
}
/** Tra mosse equivalenti (tutte perse), con `conserve` si tengono gli effetti per i giri successivi. */
const keepEffects = <T extends { m: IMove }>(xs: T[]): T[] => {
  if (!conserve) return xs;
  const r = xs.filter((x) => x.m.steps > 0);
  return r.length ? r : xs;
};
const RAGE_MAX_DEPTH = [0, 0, 7, 19] as const;

/**
 * Bot per le partite con la Rabbia (solo il Maestro): approfondimento progressivo con memoria delle posizioni e tetto di tempo. Cerca la vittoria forzata più
 * vicina; se non la vede, tra le mosse che non perdono entro la profondità raggiunta sceglie quella che lascia all'avversario meno risposte sicure
 * (invece di andare a caso). Il sonno e la rabbia si usano quando servono (vittoria forzata o unica via sicura), di rado per varietà.
 */
function botRageMove(state: IState, level: number, rand: () => number): IMove {
  const all = rootMoves(state);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const st = stOf(state);
  const next = nextList(st, all);
  const finishing = next.filter((x) => allZero(x.n.o) && !x.n.lw);
  if (finishing.length) return pick(finishing).m;
  if (fMemo0.size + lMemo0.size + [...fMemoV.values(), ...lMemoV.values()].reduce((a, m) => a + m.size, 0) > 4_000_000) {
    fMemo0.clear();
    lMemo0.clear();
    fMemoV.clear();
    lMemoV.clear();
  }
  let safe = next;
  let allLose = false;
  deadline = Date.now() + RAGE_BUDGET_MS[Math.min(level, 3)];
  nodes = 0;
  try {
    for (let d = 1; d <= RAGE_MAX_DEPTH[Math.min(level, 3)]; d++) {
      const win = next.filter((x) => settles(x.n, d));
      if (win.length) {
        deadline = Infinity;
        const rots = win.filter((x) => x.m.steps > 0);
        return pick(rots.length ? rots : win).m;
      }
      const s = next.filter((x) => !leaves(x.n, d));
      if (!s.length) {
        allLose = true;
        break;
      }
      safe = s;
    }
  } catch (e) {
    if (e !== TIMEOUT) throw e;
  }
  deadline = Infinity;
  if (allLose) return pick(keepEffects(safe)).m; // tutte le mosse perdono alla profondità successiva: resta una di quelle che reggono più a lungo
  // sonno e rabbia sono risorse uniche: si usano quando sono l'unica via sicura, ogni tanto per varietà
  const safeRots = safe.filter((x) => x.m.steps > 0);
  const specials = safe.filter((x) => x.m.steps <= 0);
  let pool = safeRots.length ? safeRots : safe;
  if (safeRots.length && specials.length && !rounds && rand() < 0.03) pool = specials;
  if (pool.length === 1) return pool[0].m;
  // pressione: meno risposte sicure lascia all'avversario, meglio è (una risposta è sicura se non permette una vittoria forzata entro 3 mezzi turni)
  const pressure = (n: St): number => {
    if (!hasMoves(n)) return 0;
    let c = 0;
    succ(n, true, (r) => {
      if (!forced(r, 3)) c++;
    });
    return c;
  };
  const scored = pool.map((x) => ({ x, p: pressure(x.n) }));
  const best = Math.min(...scored.map((y) => y.p));
  return pick(scored.filter((y) => y.p === best)).x.m;
}

/** Mossa del bot (livelli 0–3 come nel Classico), con il Sonno e, se c'è, la Rabbia tra le mosse possibili. */
/**
 * Il Maestro è fortissimo ma non infallibile, per lasciare un margine di speranza: a ogni mossa (dopo la prima) con probabilità `MAESTRO_SLIP`
 * gioca la mossa che avrebbe scelto il Difficile (una svista da giocatore forte, non una mossa a caso).
 */
export const MAESTRO_SLIP = 0.04;

export function botSleepMove(state: IState, level: number, rand: () => number): IMove {
  // Tre giri (gioco base, o con Spezza e Sigilla): il bot del modello compatto
  if (state.sleep?.rounds && (state.sleep.spezza || !(state.sleep.rage || state.sleep.fear || state.sleep.used.some((u) => !u)))) return spezzaBotMove(state, level, rand);
  const r = state.sleep?.rounds;
  // Tre giri: gli effetti valgono per tutta la partita. Se perdere questo giro non chiude la partita, un giro già perso non si difende con gli
  // effetti (servono nei giri successivi) e non li si spende «per varietà».
  conserve = labOpts.conserve && !!r && r.pts[state.current === 0 ? 1 : 0] + 1 < (r.target ?? 2);
  rounds = !!r;
  fxCapped = level >= 1 && fxBudgetSpent(state);
  if (state.sleep?.rounds && inOpening(state)) return roundsOpeningBot(state, level, rand);
  if (level >= 3 && state.turn > 0 && rand() < MAESTRO_SLIP) return botSleepMoveFor(state, 2, rand);
  return botSleepMoveFor(state, level, rand);
}

/**
 * Tre giri, bot nell'apertura. Finché una testa resta sul Fuoco nessuno può vincere: conta chi è costretto a chiudere l'apertura e in quale
 * totem. Il bot risolve l'apertura per intero (gli stati sono pochi: chi ha mosso quali teste e di quanto, al massimo 6^n) con una ricerca
 * esatta; il totem che si ottiene chiudendola si giudica con la ricerca del gioco con effetti a profondità limitata (2 mezzi turni: chi la
 * chiude lascia all'avversario un totem da completare subito? Il Maestro guarda anche 3 mezzi turni, se il tempo basta).
 * Gli effetti in apertura servono a cambiare chi dovrà chiuderla (un turno senza girare): il bot li usa solo quando con le rotazioni
 * sarebbe costretto a chiudere male. Ragiona con probabilità 30% / 65% / 85% / 96% (Facile, Medio, Difficile, Maestro).
 */
function roundsOpeningBot(state: IState, level: number, rand: () => number): IMove {
  const all = sleepMoves(state);
  const rots = all.filter((m) => m.steps > 0);
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  if (rand() >= [0.3, 0.65, 0.85, 0.96][Math.max(0, Math.min(level, 3))]) return pick(rots.length ? rots : all);
  if (!labOpts.opening) return legacyOpening(state, rots, pick);
  if (sleepMemoSize() > 6_000_000) clearSleepMemo();
  const depths = state.o.length <= 4 && level >= 2 ? [99] : level >= 3 ? [2, 3] : [2];
  let best: IMove[] | null = null;
  deadline = Date.now() + (state.o.length <= 4 ? 8000 : level >= 3 ? 1500 : 900);
  try {
    for (const d of depths) best = openingChoice(state, all, d, level >= 2);
  } catch (e) {
    if (e !== TIMEOUT) throw e;
  }
  deadline = Infinity;
  return pick(best?.length ? best : rots.length ? rots : all);
}

/**
 * Valore di una chiusura dell'apertura che la ricerca limitata non sa giudicare: di solito chiuderla è male (a 4 teste, calcolo esatto con gli
 * effetti ancora tutti in mano, l'84% dei totem che si ottengono chiudendola è vinto da chi muove dopo).
 */
const CLOSE_PRIOR = -0.6;
/** Solo per il laboratorio (confronti tra versioni del bot). */
const labOpts = { opening: true, conserve: true, winnerStarts: false };
export const setBotLab = (o: Partial<typeof labOpts>): void => {
  Object.assign(labOpts, o);
};
/** La regola semplice di prima: non chiudere l'apertura lasciando all'avversario un totem da completare subito (per i confronti). */
function legacyOpening(state: IState, rots: IMove[], pick: (a: IMove[]) => IMove): IMove {
  const safe = rots.filter((m) => {
    const n = applySleepMoveCore(state, m);
    if (inOpening(n)) return true;
    return !sleepMoves(n).some((r) => {
      try {
        return applySleepMoveCore(n, r).over;
      } catch {
        return false;
      }
    });
  });
  return pick(safe.length ? safe : rots);
}

/** Valore di una posizione dell'apertura per chi muove: 1 vince, 0 incerto, −1 perde (vedi `roundsOpeningBot`). */
function openingChoice(state: IState, all: IMove[], depth: number, useEffects: boolean): IMove[] {
  const st0 = stOf(state);
  const n = state.o.length;
  const pow = 6 ** n;
  const memo = new Map<number, number>();
  const code = (a: readonly number[]) => a.reduce((c, v, i) => c + v * 6 ** i, 0);
  /** Stato del gioco con effetti dopo la chiusura dell'apertura, con l'avversario di chi l'ha chiusa a muovere (`par` = mezzi turni dalla radice, 1 = la mossa della radice). */
  const leafSt = (o: number[], par: number): St => {
    const rootMoved = par % 2 === 1; // l'ultima mossa l'ha fatta chi muove alla radice: ora muove l'altro
    return { ...st0, o, sl: -1, an: -1, uM: rootMoved ? st0.uO : st0.uM, uO: rootMoved ? st0.uM : st0.uO, rM: rootMoved ? st0.rO : st0.rM, rO: rootMoved ? st0.rM : st0.rO, fM: rootMoved ? st0.fO : st0.fM, fO: rootMoved ? st0.fM : st0.fO, ...(st0.v2 ? { an2: -1, fz: -1 } : {}), ...(st0.tk ? { kM: rootMoved ? st0.kO : st0.kM, kO: rootMoved ? st0.kM : st0.kO } : {}) };
  };
  /** Esito della chiusura per chi l'ha fatta. */
  const leafVal = (o: number[], par: number): number => {
    const nx = leafSt(o, par);
    if (depth >= 99) return (solveSt(nx) & 1) === 1 ? -1 : 1; // esatto (a 4 teste)
    if (depth >= 2 && leaves(nx, depth)) return -1;
    if (depth >= 3 && settles(nx, depth)) return 1;
    return CLOSE_PRIOR;
  };
  const value = (o: number[], open: number[], par: number): number => {
    const k = (code(o) * pow + code(open)) * 2 + (par % 2);
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    tick();
    let best = -2;
    for (let p = 0; p < n && best < 1; p++) {
      for (let s = 1; s <= OPEN_MAX - open[p] && best < 1; s++) {
        const o2 = o.slice();
        o2[p] = mod6(o2[p] + s);
        const op2 = open.slice();
        op2[p] += s;
        const v = op2.every((u) => u > 0) ? leafVal(o2, par + 1) : -value(o2, op2, par + 1);
        if (v > best) best = v;
      }
    }
    if (best === -2) best = 0; // nessuna rotazione (non succede in pratica)
    memo.set(k, best);
    return best;
  };
  const openOf = (s: IState): number[] => s.o.map((_, p) => openTurns(s, p));
  const scored = all.map((m) => {
    if (m.steps > 0) {
      const nx = applySleepMoveCore(state, m);
      return { m, v: inOpening(nx) ? -value(nx.o, openOf(nx), 1) : leafVal(nx.o, 1) };
    }
    if (!useEffects) return { m, v: -3 };
    try {
      const nx = applySleepMoveCore(state, m);
      return { m, v: inOpening(nx) ? -value(nx.o, openOf(nx), 1) : 0 };
    } catch {
      return { m, v: -3 };
    }
  });
  const rotBest = Math.max(-1, ...scored.filter((x) => x.m.steps > 0).map((x) => x.v));
  // gli effetti sono una risorsa per tutta la partita: in apertura solo se migliorano davvero l'esito delle rotazioni
  const effBest = Math.max(-3, ...scored.filter((x) => x.m.steps <= 0).map((x) => x.v));
  if (effBest > rotBest && rotBest < 0) return scored.filter((x) => x.m.steps <= 0 && x.v === effBest).map((x) => x.m);
  return scored.filter((x) => x.m.steps > 0 && x.v === rotBest).map((x) => x.m);
}

function botSleepMoveFor(state: IState, level: number, rand: () => number): IMove {
  // Maestro: a 3–4 teste soluzione esatta; da 5 teste (l'esatto impiega 3–5 secondi a freddo e a 6 supera il limite delle mappe)
  // ricerca con approfondimento e tetto di tempo (fino a 13 mezzi turni in 1,8 s)
  // con la Rabbia anche il Difficile cerca con approfondimento (fino a 7 mezzi turni in 350 ms): a mezzi turni fissi la scala dei livelli si appiattiva
  if (state.sleep?.rage && level === 2) return botRageMove(state, level, rand);
  if (state.o.length >= 4 && level >= 3) return botRageMove(state, level, rand);
  return botSleepMoveBase(state, level, rand);
}

/**
 * Giudizio su una mossa giocata, senza il solutore esatto (ricerca limitata): `win` = la mossa forza la vittoria entro `depth` mezzi turni;
 * `err` = c'era una vittoria forzata e non è stata giocata, oppure la mossa lascia all'avversario una vittoria forzata mentre altre mosse non lo facevano;
 * `ok` = nessuna delle due cose entro l'orizzonte.
 */
export function horizonVerdict(state: IState, played: IMove, depth: number): 'win' | 'err' | 'ok' {
  const st = stOf(state);
  const all = sleepMoves(state);
  const info = nextList(st, all);
  deadline = Infinity;
  const winning = info.filter((x) => (allZero(x.n.o) && !x.n.lw) || settles(x.n, depth));
  const same = (a: IMove, b: IMove) => a.pos === b.pos && a.steps === b.steps && a.to === b.to;
  if (winning.length) return winning.some((x) => same(x.m, played)) ? 'win' : 'err';
  const pn = info.find((x) => same(x.m, played));
  if (pn && leaves(pn.n, depth) && info.some((x) => !leaves(x.n, depth))) return 'err';
  return 'ok';
}

/**
 * Esito esatto dal totem di partenza con il Sonno (prima mossa di un solo scatto): chi inizia vince? e tra quanti mezzi turni finisce
 * (chi vince cerca di finire presto, chi perde di resistere il più possibile). Serve alla regola della torta e alle tabelle delle partenze.
 */
export function sleepStartResult(o: readonly number[], rage = true): { win: boolean; plies: number } {
  const g = withSleep(createGameFrom(o, 0), false, rage, false, false); // il gioco classico: Sonno e Rabbia (senza Rabbia, solo Sonno)
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const m of sleepMoves(g)) {
    const n = applySleepMove(g, m);
    let win: boolean;
    let plies: number;
    if (n.over) {
      win = n.winner === 0;
      plies = 1;
    } else {
      const v = solveSt(stOf(n));
      if (n.current === 0) {
        win = (v & 1) === 1; // l'avversario ha saltato il turno: muove ancora chi ha iniziato
        plies = (v >> 1) + 2;
      } else {
        win = (v & 1) === 0;
        plies = (v >> 1) + 1;
      }
    }
    if (win) bestWin = Math.min(bestWin, plies);
    else worstLoss = Math.max(worstLoss, plies);
  }
  return bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
}

/** Con il Sonno, chi inizia vince con gioco perfetto da questo totem (prima mossa di un solo scatto)? */
export const sleepStartingPlayerWins = (o: readonly number[], rage = true): boolean => sleepStartResult(o, rage).win;

/** Svuota la memoria del solutore (serve solo agli script che risolvono migliaia di partenze). */
export const clearSleepMemo = (): void => {
  memo0.clear();
  memoV.clear();
};
export const sleepMemoSize = (): number => memo0.size + [...memoV.values()].reduce((a, m) => a + m.size, 0);

// ───────────────────────────── Perché una mossa non si può fare (solo per i messaggi) ─────────────────────────────

/** Perché il gruppo che contiene `pos` non ruota in questo momento. `rage`: ruotando si allineerebbe con la testa arrabbiata `angry` (`inGroup`: è nel gruppo stesso). */
export type RotateWhy =
  | { kind: 'sleeper' | 'anchored' | 'frightened' | 'openingDone' | 'openingTurned' | 'fire' | 'hot' | 'other' }
  | { kind: 'rage'; angry: number; inGroup: boolean };

/** Prima testa arrabbiata il cui collegamento si chiuderebbe con la rotazione `o → o2`. */
const angryClosed = (state: MoveCtx, o2: readonly number[]): number | undefined => angrySet(state).find((an) => closesAngryLink(state.o, o2, an));

/**
 * Stesso ordine dei filtri di `rotationMoves`: prima il Fuoco per ultimo, poi il giunto appena spezzato, poi la Rabbia.
 * Serve solo a dire al giocatore il vero motivo; non decide nulla.
 */
export function whyCannotRotate(state: MoveCtx, pos: number): RotateWhy {
  const sl = sleeperOf(state);
  if (pos === sl) return { kind: 'sleeper' };
  if (inOpening(state)) {
    if (frightenedAt(state, pos)) return { kind: 'frightened' };
    if (state.sleep?.fireOpen && openTurns(state, pos) > 0) return { kind: 'openingTurned' };
    const max = Math.min(5, OPEN_MAX - openTurns(state, pos));
    if (max <= 0) return { kind: 'openingDone' };
    for (let s = 1; s <= max; s++) {
      const an = angryClosed(state, rotated(state.o, [pos], s));
      if (an === undefined) return { kind: 'other' };
    }
    const an = angryClosed(state, rotated(state.o, [pos], 1));
    return an === undefined ? { kind: 'other' } : { kind: 'rage', angry: an, inGroup: an === pos };
  }
  const g = sleepGroupInfo(state.o, sl, pos);
  if (!g) return { kind: 'other' };
  if (g.members.some((q) => frightenedAt(state, q))) return { kind: 'frightened' };
  if (g.anchored || g.max === 0) return { kind: 'anchored' };
  const restrict = !state.sleep?.v2 && fireRuleBinds(state);
  let max = restrict ? fireCap(state.o, g) : g.max;
  if (max <= 0) return { kind: 'fire' };
  if (state.turn === 0) max = Math.min(max, firstMoveSteps(state.o.length));
  const hot = state.sleep?.hot;
  const steps: number[] = [];
  for (let s = 1; s <= max; s++) if (!(hot !== undefined && ((g.lo === hot && s === g.below) || (g.hi + 1 === hot && s === g.above)))) steps.push(s);
  if (!steps.length) return { kind: 'hot' };
  for (const s of steps) if (angryClosed(state, rotated(state.o, g.members, s)) === undefined) return { kind: 'other' };
  const an = angryClosed(state, rotated(state.o, g.members, steps[0]))!;
  return { kind: 'rage', angry: an, inGroup: g.members.includes(an) };
}

/** Perché la testa in `pos` non può volare adesso. `rage`: ogni volo chiuderebbe un collegamento della testa arrabbiata `angry`. */
export type FlyWhy = { kind: 'notBird' | 'sleeper' | 'aligned' | 'noSpot' | 'other' } | { kind: 'rage'; angry: number };
export function whyCannotFly(state: MoveCtx, pos: number): FlyWhy {
  if (!isBirdAt(state, pos)) return { kind: 'notBird' };
  if (pos === state.sleep?.sleeper) return { kind: 'sleeper' };
  if (!state.sleep?.libera && isAlignedAt(state.o, pos)) return { kind: 'aligned' };
  const open: { o: number[]; ids: number[] }[] = [];
  for (let j = 0; j < pos; j++) {
    if (isBirdAt(state, j)) continue;
    const r = fearShift(state.o, pos, j);
    if (!r.o.every((v, k) => v === state.o[k])) open.push(r);
  }
  if (!open.length) return { kind: 'noSpot' };
  const an = angrySet(state).find((a) => open.every((r) => shiftClosesAngry(state.o, r.o, r.ids, a)));
  return an === undefined ? { kind: 'other' } : { kind: 'rage', angry: an };
}

/** Perché quella testa non può ricevere il Sonno o la Rabbia (a parte il momento: per quello vedi la schermata). */
export function whyNoMagicOn(state: Pick<IState, 'o' | 'turn' | 'current' | 'over' | 'sleep'>, kind: 'sleep' | 'rage', pos: number): 'received' | 'aligns' | 'pair' | 'openingTurns' | 'other' {
  if (state.sleep?.slept.includes(pos)) return 'received';
  if (kind === 'sleep') return 'other';
  if (state.sleep?.v2) return 'pair';
  if (detachAligns(state.o, pos)) return 'aligns';
  if (inOpening(state) && isAlignedAt(state.o, pos) && openTurns(state, pos) >= OPEN_MAX) return 'openingTurns';
  return 'other';
}
