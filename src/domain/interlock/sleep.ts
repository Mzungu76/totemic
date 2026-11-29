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
import { createGameFrom, firstMoveSteps, type IMove, type IState, type SleepState } from './model';

export const NO_SLEEP: SleepState = { sleeper: -1, left: 0, used: [false, false], slept: [] };
export const withSleep = (g: IState, fireLast = false, rage = false, fear = false, v2 = false): IState => ({
  ...g,
  sleep: {
    sleeper: -1,
    left: 0,
    used: [false, false],
    slept: [],
    ...(fireLast ? { fireLast: true } : {}),
    ...(rage || fear ? { rage: true, angry: -1, rageUsed: [false, false] as [boolean, boolean] } : {}),
    ...(fear ? { fear: true, fearUsed: [false, false] as [boolean, boolean], perm: g.o.map((_, i) => i) } : {}),
    ...(v2 ? { v2: true } : {}),
  },
});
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
/** Teste arrabbiate adesso (nella versione torneo 2 possono essere un intero gruppo). */
export const angrySet = (s: Pick<IState, 'sleep'>): number[] => s.sleep?.angryAll ?? ((s.sleep?.angry ?? -1) >= 0 ? [s.sleep!.angry!] : []);
/** Il legame `l` esiste (versione 2)? Chi dorme è un muro: non ha legami, né sotto né sopra. */
const validLink = (l: number, sl: number) => sl < 0 || (l === 0 ? sl !== 0 : l - 1 !== sl && l !== sl);
/** La mossa da `o` a `o2` chiude un collegamento che riguarda una delle teste arrabbiate? */
function closesAngry(state: Pick<IState, 'sleep' | 'o'>, o: readonly number[], o2: readonly number[]): boolean {
  const set = angrySet(state);
  if (!set.length) return false;
  const v2 = !!state.sleep?.v2;
  const sl = state.sleep?.sleeper ?? -1;
  return set.some((an) => [an, an + 1].some((l) => l < o.length && (!v2 || validLink(l, sl)) && !linkClosed(o, l) && linkClosed(o2, l)));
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
 * Mosse di rotazione in apertura: una testa qualsiasi (non quella che dorme) ruota da sola di 1..5 scatti, senza oltrepassare il Fuoco;
 * nessun incollaggio e nessun limite sulla prima mossa. La Rabbia vale come sempre: l'arrabbiato non può chiudere collegamenti.
 */
function openingMoves(state: MoveCtx): IMove[] {
  const out: IMove[] = [];
  const sl = sleeperOf(state);
  for (let p = 0; p < state.o.length; p++) {
    if (p === sl) continue;
    const fr = frightenedAt(state, p);
    if (fr && fr.owner !== state.current) continue; // la testa impaurita la muove solo chi l'ha impaurita
    const max = Math.min(5, OPEN_MAX - openTurns(state, p), fr ? 1 : 5);
    for (let s = 1; s <= max; s++) if (!closesAngry(state, state.o, rotated(state.o, [p], s))) out.push({ pos: p, steps: s });
  }
  return out;
}

/** La testa in `pos` è impaurita (versione torneo 2)? */
export const frightenedAt = (state: Pick<IState, 'sleep'>, pos: number): { pos: number; owner: 0 | 1 } | undefined => state.sleep?.frightened?.find((f) => f.pos === pos);
function rotationMoves(state: MoveCtx, restrict: boolean): IMove[] {
  if (inOpening(state)) return openingMoves(state);
  const out: IMove[] = [];
  const all: IMove[] = [];
  for (const g of awakeGroups(state.o, sleeperOf(state))) {
    const fr = g.members.length === 1 ? frightenedAt(state, g.members[0]) : undefined;
    if (fr && fr.owner !== state.current) continue; // la testa impaurita la muove solo chi l'ha impaurita
    let max = restrict ? fireCap(state.o, g) : g.max;
    if (fr) max = Math.min(max, 1); // e solo di uno scatto
    if (state.turn === 0) max = Math.min(max, firstMoveSteps(state.o.length));
    for (let s = 1; s <= max; s++) {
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
  if (s?.v2) return !!s.fear && !state.over && state.turn > 0 && !s.fearUsed![state.current];
  return !!s?.fear && !state.over && state.turn > 0 && !s.fearUsed![state.current] && s.sleeper < 0 && (s.angry ?? -1) < 0;
}
/** Versione torneo 2: si può far paura a questa testa? Non ha ricevuto altri effetti e, ruotando di uno scatto, non si allineerebbe (altrimenti la paura finirebbe subito). */
function canFearHead(state: MoveCtx, i: number): boolean {
  const s = state.sleep!;
  if (s.slept.includes(i) || i === s.sleeper) return false;
  if (inOpening(state) && openTurns(state, i) >= OPEN_MAX) return false; // in Caos una testa non torna mai a 0°
  return !detachAligns(state.o, i, s.sleeper);
}
/** Versione torneo 2: si può togliere la Paura dell'avversario con la propria? */
export function canCancelFear(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.v2 && !!s.fear && !state.over && state.turn > 0 && !s.fearUsed![state.current] && !!s.frightened?.some((f) => f.owner !== state.current);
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
  if (state.sleep?.v2) {
    // Versione 2: la Paura si gioca su una testa (che ruota subito di uno scatto e passa sotto il controllo di chi la gioca); oppure toglie quella dell'avversario
    if (canFear(state)) {
      for (let i = 0; i < state.o.length; i++) {
        if ((pos !== undefined && i !== pos) || !canFearHead(state, i)) continue;
        out.push({ pos: i, steps: -2 });
      }
    }
    if (pos === undefined && canCancelFear(state)) out.push({ pos: state.sleep.frightened!.find((f) => f.owner !== state.current)!.pos, steps: -3 });
    return out;
  }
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

function sleepActions(state: MoveCtx): IMove[] {
  const out: IMove[] = [];
  if (canSleep(state)) for (let i = 0; i < state.o.length; i++) if (canSleepAnimal(state, i)) out.push({ pos: i, steps: 0 });
  if (canRage(state)) for (let i = 0; i < state.o.length; i++) if (canRageAnimal(state, i)) out.push({ pos: i, steps: -1 });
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
  if (state.sleep?.rage) {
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
  return !!s && !state.over && state.turn > 0 && !s.used[state.current] && (!!s.v2 || (s.sleeper < 0 && (s.angry ?? -1) < 0));
}

/** Variante Rabbia: può far arrabbiare un animale adesso chi sta per muovere? (Una volta per giocatore; mai alla prima mossa; solo se non c'è già un sonno o una rabbia.) */
export function canRage(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.rage && !state.over && state.turn > 0 && !s.rageUsed![state.current] && (!!s.v2 || (s.sleeper < 0 && (s.angry ?? -1) < 0));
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
export function canRageAnimal(state: Pick<IState, 'o' | 'turn' | 'current' | 'over' | 'sleep'>, pos: number): boolean {
  if (state.sleep?.v2 && canRage(state) && !state.sleep.slept.includes(pos) && !inOpening(state)) {
    // Versione 2: se la testa è in un gruppo incollato si arrabbia tutto il gruppo (nessuno stacco): nessun divieto
    const g = sleepGroupInfo(state.o, state.sleep.sleeper, pos);
    if (g && g.members.length > 1) return true;
  }
  if (!canRage(state) || state.sleep!.slept.includes(pos) || detachAligns(state.o, pos, state.sleep!.v2 ? state.sleep!.sleeper : -1)) return false;
  // in apertura una testa allineata si stacca di uno scatto: non può farlo se ha già fatto il giro intero (si è fermata sul Fuoco)
  return !(inOpening(state) && isAlignedAt(state.o, pos) && openTurns(state, pos) >= OPEN_MAX);
}
/** La testa `i` è allineata con un vicino o (la base) con il Fuoco? */
const isAlignedAt = (o: readonly number[], i: number, wall = -1): boolean => (i > 0 && i - 1 !== wall && o[i - 1] === o[i]) || (i < o.length - 1 && i + 1 !== wall && o[i + 1] === o[i]) || (i === 0 && o[0] === 0);

/** Può addormentare proprio quell'animale? Ogni animale si addormenta una sola volta per partita, da chiunque. */
export function canSleepAnimal(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>, pos: number): boolean {
  return canSleep(state) && !state.sleep!.slept.includes(pos);
}

export function sleepMoves(state: MoveCtx): IMove[] {
  return [...rotationMoves(state, fireRuleBinds(state)), ...sleepActions(state)];
}

function rotated(o: readonly number[], members: readonly number[], steps: number): number[] {
  const r = [...o];
  for (const j of members) r[j] = mod6(r[j] + steps);
  return r;
}
const allZero = (o: readonly number[]) => o.every((x) => x === 0);

/** Versione torneo 2: una testa impaurita che si trova allineata (con una vicina o, la base, con il Fuoco) smette di essere impaurita. */
function dropFear(next: IState): IState {
  const sl = next.sleep;
  if (!sl?.v2 || !sl.frightened?.length) return next;
  const ended = sl.frightened.filter((f) => isAlignedAt(next.o, f.pos, sl.sleeper));
  if (!ended.length) return next;
  const last = next.log[next.log.length - 1];
  return {
    ...next,
    sleep: { ...sl, frightened: sl.frightened.filter((f) => !ended.includes(f)) },
    log: last ? [...next.log.slice(0, -1), { ...last, fearEnd: ended.map((f) => f.pos) }] : next.log,
  };
}

export function applySleepMove(state: IState, m: IMove): IState {
  const sl = state.sleep;
  if (!sl) throw new Error('Partita senza Sonno');
  if (state.over) throw new Error('Partita finita');
  const me = state.current;
  const other: 0 | 1 = me === 0 ? 1 : 0;
  const finish = (next0: IState): IState => {
    const next = dropFear(next0);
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
      sleep: { ...next.sleep!, sleeper: -1, left: 0, ...(next.sleep!.rage ? { angry: -1 } : {}), ...(next.sleep!.v2 ? { angryAll: undefined } : {}) },
      log: [...next.log.slice(0, -1), { ...last, skipped: skipper }],
    };
    const passed = dropFear(passed0);
    // (non può succedere che non abbia mosse nemmeno chi ha appena mosso: con tutti svegli e il totem non finito c'è sempre una rotazione)
    return sleepMoves(passed).length > 0 ? passed : { ...passed, over: true, winner: me };
  };
  if (sl.v2 && (m.steps === -2 || m.steps === -3)) {
    const fearUsed: [boolean, boolean] = me === 0 ? [true, sl.fearUsed![1]] : [sl.fearUsed![0], true];
    const end = { sleeper: -1, left: 0, angry: -1, angryAll: undefined } as const; // la mossa mette fine al sonno e alla rabbia in corso
    if (m.steps === -3) {
      // si toglie la Paura dell'avversario con la propria
      if (!canCancelFear(state)) throw new Error(`Paura non permessa: ${JSON.stringify(m)}`);
      const target = sl.frightened!.find((f) => f.owner !== me)!;
      return finish({
        ...state,
        current: other,
        turn: state.turn + 1,
        sleep: { ...sl, ...end, fearUsed, frightened: sl.frightened!.filter((f) => f !== target) },
        log: [...state.log, { player: me, move: { pos: target.pos, steps: -3 }, gluedBelow: false, gluedAbove: false, paura: { kind: 'cancel', pos: target.pos } }],
      });
    }
    if (!canFear(state) || !canFearHead(state, m.pos)) throw new Error(`Paura non permessa: ${JSON.stringify(m)}`);
    // la testa ruota subito di uno scatto (e quindi si stacca da un eventuale allineamento) e passa sotto il controllo di chi la gioca
    const open = inOpening(state) ? sl.open!.map((u, a) => (a === animalAt(state, m.pos) ? u + 1 : u)) : sl.open;
    return finish({
      ...state,
      o: state.o.map((v, i) => (i === m.pos ? mod6(v + 1) : v)),
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, ...end, fearUsed, frightened: [...(sl.frightened ?? []), { pos: m.pos, owner: me }], slept: [...sl.slept, m.pos], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'f'], ...(open ? { open } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -2 }, gluedBelow: false, gluedAbove: false, paura: { kind: 'on', pos: m.pos } }],
    });
  }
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
      sleep: { ...sl, fearUsed, perm: ids.map((k) => perm0[k]), slept: [...sl.slept.map((p) => ids.indexOf(p)), m.to], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'f'] },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: -2, to: m.to }, gluedBelow: false, gluedAbove: false, fear: { animal: perm0[m.pos], from: m.pos, to: m.to } }],
    });
  }
  if (m.steps === -1) {
    if (m.pos < 0 || m.pos >= state.o.length || !canRageAnimal(state, m.pos)) throw new Error(`Rabbia non permessa: ${JSON.stringify(m)}`);
    const n = state.o.length;
    // se è allineato con un vicino si stacca subito di uno scatto
    // allineato con un vicino o con il Fuoco (la base a 0): il Fuoco è un allineamento come gli altri, e si stacca di uno scatto
    const glued = isAlignedAt(state.o, m.pos, sl.v2 ? sl.sleeper : -1);
    void n;
    const o = glued ? state.o.map((v, i) => (i === m.pos ? mod6(v + 1) : v)) : [...state.o];
    // in apertura lo scatto di stacco conta nel giro della testa
    const open = glued && inOpening(state) ? sl.open!.map((u, a) => (a === animalAt(state, m.pos) ? u + 1 : u)) : sl.open;
    const rageUsed: [boolean, boolean] = me === 0 ? [true, sl.rageUsed![1]] : [sl.rageUsed![0], true];
    // versione 2: se la testa è in un gruppo incollato si arrabbia tutto il gruppo, che resta unito (nessuno stacco)
    const grp = sl.v2 && !inOpening(state) ? sleepGroupInfo(state.o, sl.sleeper, m.pos) : null;
    if (grp && grp.members.length > 1) {
      const fresh = grp.members.filter((q) => !sl.slept.includes(q));
      return finish({
        ...state,
        current: other,
        turn: state.turn + 1,
        sleep: { ...sl, sleeper: -1, left: 0, angry: m.pos, angryAll: grp.members, rageUsed, slept: [...sl.slept, ...fresh], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), ...fresh.map(() => 'r' as const)] },
        log: [...state.log, { player: me, move: { pos: m.pos, steps: -1 }, gluedBelow: false, gluedAbove: false, rage: m.pos, detached: false }],
      });
    }
    return finish({
      ...state,
      o,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, angry: m.pos, rageUsed, slept: [...sl.slept, m.pos], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'r'], ...(open ? { open } : {}), ...(sl.v2 ? { sleeper: -1, left: 0, angryAll: undefined } : {}) },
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
      sleep: { ...sl, sleeper: m.pos, left: 1, used, slept: [...sl.slept, m.pos], ...(sl.rage ? { fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'z' as const] } : {}), ...(sl.v2 ? { angry: -1, angryAll: undefined } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: 0 }, gluedBelow: false, gluedAbove: false, sleep: m.pos }],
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
      sleep: { ...sl, open: sl.open!.map((u, a) => (a === animal ? u + m.steps : u)), sleeper: left0 > 0 ? sl.sleeper : -1, left: Math.max(0, left0), ...(sl.rage ? { angry: -1 } : {}), ...(sl.v2 ? { angryAll: undefined } : {}) },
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
    sleep: { ...sl, sleeper: left > 0 ? sl.sleeper : -1, left: Math.max(0, left), ...(sl.rage ? { angry: -1 } : {}), ...(sl.v2 ? { angryAll: undefined } : {}) },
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
  /** Mossa che allinea tutto mentre un animale dorme: il totem si completa al suo risveglio, quindi vince chi l'ha addormentato (chi ha mosso perde). */
  lw?: 0 | 1;
}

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
  const canSleepHere = canSleepNow && !st.uM && st.sl < 0 && st.an < 0;
  const canRageHere = canSleepNow && st.rg === 1 && !st.rM && st.sl < 0 && st.an < 0;
  // Fuoco per ultimo: le rotazioni che portano la base sul Fuoco senza fare Makoka si tengono da parte (permesse solo se non c'è altro)
  const held: { n: St; mv: IMove }[] = [];
  let any = false;
  eachMovable(st.o, st.sl, (lo, hi, max) => {
    for (let s = 1; s <= max; s++) {
      const r = st.o.slice();
      for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s);
      const n: St = { o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm, fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: st.fe, fM: st.fO, fO: st.fM };
      if (st.sl >= 0 && allZero(r)) n.lw = 1;
      if (st.fl && lo === 0 && r[0] === 0 && !allZero(r)) held.push({ n, mv: { pos: lo, steps: s } });
      else if (st.an >= 0 && closesAngryLink(st.o, r, st.an)) continue; // Rabbia: nessuna eccezione, la mossa non è legale
      else { any = true; cb(n, false, { pos: lo, steps: s }); }
    }
  });
  if (canSleepHere) for (let i = 0; i < st.o.length; i++) if (!(st.sm & (1 << i))) { any = true; cb({ o: st.o, sl: i, uM: st.uO, uO: 1, sm: st.sm | (1 << i), fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: st.fe, fM: st.fO, fO: st.fM }, true, { pos: i, steps: 0 }); }
  if (canRageHere) for (let i = 0; i < st.o.length; i++) if (!(st.sm & (1 << i)) && !detachAligns(st.o, i)) {
    any = true;
    const n = st.o.length;
    const glued = (i > 0 && st.o[i - 1] === st.o[i]) || (i < n - 1 && st.o[i + 1] === st.o[i]) || (i === 0 && st.o[0] === 0);
    const r = glued ? st.o.map((v, k) => (k === i ? mod6(v + 1) : v)) : st.o;
    cb({ o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm | (1 << i), fl: st.fl, rg: 1, an: i, rM: st.rO, rO: 1, fe: st.fe, fM: st.fO, fO: st.fM }, true, { pos: i, steps: -1 });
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
        cb({ o: o2, sl: -1, uM: st.uO, uO: st.uM, sm: sm2, fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, fe: 1, fM: st.fO, fO: 1 }, true, { pos: i, steps: -2, to: j });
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
  const done = st.uM && st.uO && (!st.rg || (st.rM && st.rO)) && (!st.fe || (st.fM && st.fO));
  const base = ((c * 7 + st.sl + 1) * 4 + st.uM * 2 + st.uO) * 64 + (done ? 0 : st.sm);
  const k = st.rg ? ((base * 7 + st.an + 1) * 4 + st.rM * 2 + st.rO) * 2 + 1 : base * 2;
  return k * 5 + (st.fe ? 1 + st.fM * 2 + st.fO : 0);
};
const memo = new Map<number, number>(); // plies·2 + (1 se chi muove vince)

/**
 * Ha mosse chi muove in `st`? Senza generarle: può addormentare (se non l'ha già fatto e nessuno dorme), oppure sopra l'animale che dorme
 * c'è un gruppo libero, oppure c'è un blocco sveglio non a 0 (il suo gruppo non è ancorato al Fuoco, quindi ha almeno uno scatto).
 */
function hasMoves(st: St): boolean {
  if (st.an >= 0) {
    // Rabbia in corso: possono mancare le mosse (ogni rotazione allineerebbe l'arrabbiato)
    let any = false;
    succ(st, true, () => { any = true; });
    return any;
  }
  if (st.sl < 0 && st.an < 0) {
    const free = st.sm !== (1 << st.o.length) - 1; // c'è ancora un animale che non ha ricevuto nessun effetto
    if (free && (!st.uM || (st.rg === 1 && !st.rM))) return true;
  }
  if (st.sl >= 0 && st.sl < st.o.length - 1) return true; // sopra chi dorme c'è un gruppo libero (senza Fuoco): ha sempre scatti
  for (let i = 0; i < st.o.length; i++) if (i !== st.sl && st.o[i] !== 0) return true;
  return false;
}
/** Se chi deve muovere in `n` non ha mosse salta il turno: l'animale che dormiva si sveglia e muove ancora chi ha appena mosso. */
const passed = (n: St): St => ({ o: n.o, sl: -1, uM: n.uO, uO: n.uM, sm: n.sm, fl: n.fl, rg: n.rg, an: -1, rM: n.rO, rO: n.rM, fe: n.fe, fM: n.fO, fO: n.fM });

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
  return { o: [...state.o], sl: sl.sleeper, uM: sl.used[state.current] ? 1 : 0, uO: sl.used[state.current === 0 ? 1 : 0] ? 1 : 0, sm: sl.slept.reduce((m, p) => m | (1 << p), 0), fl: sl.fireLast ? 1 : 0, rg: sl.rage ? 1 : 0, an: sl.angry ?? -1, rM: sl.rageUsed?.[state.current] ? 1 : 0, rO: sl.rageUsed?.[state.current === 0 ? 1 : 0] ? 1 : 0, fe: sl.fear ? 1 : 0, fM: sl.fearUsed?.[state.current] ? 1 : 0, fO: sl.fearUsed?.[state.current === 0 ? 1 : 0] ? 1 : 0 };
}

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
  if ((++nodes & 511) === 0 && Date.now() > deadline) throw TIMEOUT;
};
const fMemo = new Map<number, boolean>();
const lMemo = new Map<number, boolean>();
const memoKey = (st: St, depth: number) => ((keyOf(st) * 8 + st.o.length) * 2 + st.fl) * 32 + depth;
function forced(st: St, depth: number): boolean {
  if (allZero(st.o) || depth <= 0) return false;
  tick();
  const mk = memoKey(st, depth);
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

const BOT_DEPTH = [1, 3, 5, 99] as const;
/** Con la Rabbia gli stati sono troppi per il solutore esatto nel browser: il Maestro cerca fino a questa profondità (mezzi turni). */
export const RAGE_MAESTRO_DEPTH = 9;

/** Mossa del bot «di base» (profondità fissa; con il Maestro esatto se non c'è la Rabbia). */
export function botSleepMoveBase(state: IState, level: number, rand: () => number): IMove {
  const all = sleepMoves(state);
  const rots = all.filter((m) => m.steps > 0);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const st = stOf(state);
  let depth: number = BOT_DEPTH[Math.min(level, BOT_DEPTH.length - 1)];
  if (depth >= 99 && st.rg) depth = RAGE_MAESTRO_DEPTH;
  const evalNext = (m: IMove) => {
    let res: St | null = null;
    succ(st, true, (n, _s, mv) => {
      if (mv.pos === m.pos && mv.steps === m.steps && mv.to === m.to) res = n;
    });
    return res as unknown as St;
  };
  const next = all.map((m) => ({ m, n: evalNext(m) }));
  const finishing = next.filter((x) => allZero(x.n.o) && !x.n.lw);
  if (finishing.length) return pick(finishing).m;
  if (depth >= 99) {
    const res = next.map((x) => after(x.n));
    const w = next.filter((_, i) => res[i].win);
    if (w.length) return pick(w).m;
    const best = Math.max(...res.map((r) => r.plies));
    return pick(next.filter((_, i) => res[i].plies === best)).m;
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
    if (safeRots.length && sleepy.length && rand() < 0.03) return pick(sleepy).m;
    return pick(safeRots.length ? safeRots : safe).m;
  }
  // nessuna mossa sembra salvarsi entro il suo orizzonte: ritarda la sconfitta quanto riesce a vedere (come nel Classico)
  const dist = next.map((x) => lossDistance(x.n, depth - 1));
  const far = Math.max(...dist);
  return pick(next.filter((_, i) => dist[i] === far)).m;
}

/** Stato successivo a una mossa (per la ricerca). */
function nextOf(st: St, m: IMove): St {
  let res: St | null = null;
  succ(st, true, (n, _s, mv) => {
    if (mv.pos === m.pos && mv.steps === m.steps && mv.to === m.to) res = n;
  });
  return res as unknown as St;
}

/** Con la Rabbia: tempo massimo (ms) e profondità massima della ricerca del Maestro (gli altri livelli usano `botSleepMoveBase`). */
const RAGE_BUDGET_MS = [0, 0, 350, 1800] as const;
const RAGE_MAX_DEPTH = [0, 0, 7, 13] as const;

/**
 * Bot per le partite con la Rabbia (solo il Maestro): approfondimento progressivo con memoria delle posizioni e tetto di tempo. Cerca la vittoria forzata più
 * vicina; se non la vede, tra le mosse che non perdono entro la profondità raggiunta sceglie quella che lascia all'avversario meno risposte sicure
 * (invece di andare a caso). Il sonno e la rabbia si usano quando servono (vittoria forzata o unica via sicura), di rado per varietà.
 */
function botRageMove(state: IState, level: number, rand: () => number): IMove {
  const all = sleepMoves(state);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const st = stOf(state);
  const next = all.map((m) => ({ m, n: nextOf(st, m) }));
  const finishing = next.filter((x) => allZero(x.n.o) && !x.n.lw);
  if (finishing.length) return pick(finishing).m;
  if (fMemo.size + lMemo.size > 4_000_000) {
    fMemo.clear();
    lMemo.clear();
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
  if (allLose) return pick(safe).m; // tutte le mosse perdono alla profondità successiva: resta una di quelle che reggono più a lungo
  // sonno e rabbia sono risorse uniche: si usano quando sono l'unica via sicura, ogni tanto per varietà
  const safeRots = safe.filter((x) => x.m.steps > 0);
  const specials = safe.filter((x) => x.m.steps <= 0);
  let pool = safeRots.length ? safeRots : safe;
  if (safeRots.length && specials.length && rand() < 0.03) pool = specials;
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
export function botSleepMove(state: IState, level: number, rand: () => number): IMove {
  if (state.sleep?.rage && level >= 3) return botRageMove(state, level, rand); // solo il Maestro: il Difficile resta com'è, così la scala dei livelli non si appiattisce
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
  const info = all.map((m) => ({ m, n: nextOf(st, m) }));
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
export function sleepStartResult(o: readonly number[], fireLast = false): { win: boolean; plies: number } {
  const g = withSleep(createGameFrom(o, 0), fireLast);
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
export const sleepStartingPlayerWins = (o: readonly number[], fireLast = false): boolean => sleepStartResult(o, fireLast).win;

/** Svuota la memoria del solutore (serve solo agli script che risolvono migliaia di partenze). */
export const clearSleepMemo = (): void => memo.clear();
export const sleepMemoSize = (): number => memo.size;
