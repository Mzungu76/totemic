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
export const withSleep = (g: IState, fireLast = false, rage = false, chase = false): IState => ({
  ...g,
  sleep: {
    sleeper: -1,
    left: 0,
    used: [false, false],
    slept: [],
    ...(fireLast ? { fireLast: true } : {}),
    ...(rage || chase ? { rage: true, angry: -1, rageUsed: [false, false] as [boolean, boolean] } : {}),
    ...(chase ? { chase: true, chaseUsed: [false, false] as [boolean, boolean] } : {}),
  },
});
const isRot = (m: IMove): boolean => m.steps > 0 && m.chaser === undefined;
export const isChaseMove = (m: IMove): boolean => m.chaser !== undefined;
export const isSleepMove = (m: IMove): boolean => m.steps === 0;
/** Quale effetto ha ricevuto l'animale `pos` in questa partita (null = nessuno). */
export function effectOfAnimal(state: Pick<IState, 'sleep'>, pos: number): 'sleep' | 'rage' | 'chase' | null {
  const s = state.sleep;
  const k = s ? s.slept.indexOf(pos) : -1;
  if (!s || k < 0) return null;
  const f = s.fx?.[k] ?? 'z';
  return f === 'r' ? 'rage' : f === 'c' ? 'chase' : 'sleep';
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
const angryOf = (s: Pick<IState, 'sleep'>) => s.sleep?.angry ?? -1;
/** Il legame `l` (tra il blocco l−1 e il blocco l; il legame 0 è quello con il Fuoco) è chiuso? */
const linkClosed = (o: readonly number[], l: number) => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
/** La mossa da `o` a `o2` chiude un collegamento che riguarda l'animale arrabbiato `an` (con un vicino o, se è la base, con il Fuoco)? */
function closesAngryLink(o: readonly number[], o2: readonly number[], an: number): boolean {
  return [an, an + 1].some((l) => l < o.length && !linkClosed(o, l) && linkClosed(o2, l));
}
function rotationMoves(state: MoveCtx, restrict: boolean): IMove[] {
  const out: IMove[] = [];
  const all: IMove[] = [];
  const an = angryOf(state);
  for (const g of awakeGroups(state.o, sleeperOf(state))) {
    let max = restrict ? fireCap(state.o, g) : g.max;
    if (state.turn === 0) max = Math.min(max, firstMoveSteps(state.o.length));
    for (let s = 1; s <= max; s++) {
      const m = { pos: g.lo, steps: s };
      all.push(m);
      // Rabbia: durante la mossa dell'avversario l'animale arrabbiato non può chiudere nessun collegamento
      if (an < 0 || !closesAngryLink(state.o, rotated(state.o, g.members, s), an)) out.push(m);
    }
  }
  return out.length ? out : all; // se la Rabbia non lascia nessuna mossa, tutte tornano permesse (la partita deve finire)
}
function sleepActions(state: MoveCtx): IMove[] {
  const out: IMove[] = [];
  if (canSleep(state)) for (let i = 0; i < state.o.length; i++) if (canSleepAnimal(state, i)) out.push({ pos: i, steps: 0 });
  if (canRage(state)) for (let i = 0; i < state.o.length; i++) if (canRageAnimal(state, i)) out.push({ pos: i, steps: -1 });
  out.push(...chaseMoves(state));
  return out;
}

// ───────────────────────────── Inseguimento ─────────────────────────────

/** Gruppi di blocchi adiacenti con la stessa direzione (senza animali che dormono: l'Inseguimento non si usa mentre c'è un effetto). */
function runsOf(o: readonly number[]): { lo: number; hi: number }[] {
  const out: { lo: number; hi: number }[] = [];
  for (let lo = 0; lo < o.length; ) {
    let hi = lo;
    while (hi + 1 < o.length && o[hi + 1] === o[lo]) hi++;
    out.push({ lo, hi });
    lo = hi + 1;
  }
  return out;
}
/** Dopo che il primo animale `first` ha girato (orientamenti `o1`): i possibili inseguitori, cioè il blocco più basso di ogni altro gruppo che non sia fermo al Fuoco e che non abbia già la stessa direzione. */
export function chaseFollowers(o1: readonly number[], first: number): number[] {
  const out: number[] = [];
  for (const { lo, hi } of runsOf(o1)) {
    if (first >= lo && first <= hi) continue;
    if (lo === 0 && o1[0] === 0) continue;
    if (o1[lo] === o1[first]) continue;
    out.push(lo);
  }
  return out;
}
/** I gruppi che possono inseguire (blocco più basso `lo` e più alto `hi`) se il gruppo di `pos` gira di `steps`: serve all'interfaccia per evidenziarli. */
export function chaseTargets(state: MoveCtx, pos: number, steps: number): { lo: number; hi: number }[] {
  const los = new Set(chaseMoves(state, pos, steps).map((m) => m.chaser));
  const g = awakeGroups(state.o, -1).find((x) => x.members.includes(pos));
  if (!g || los.size === 0) return [];
  return runsOf(rotated(state.o, g.members, steps)).filter((r) => los.has(r.lo));
}
/** Orientamenti dopo un Inseguimento: il gruppo di `m.pos` gira di `m.steps`, poi il gruppo di `m.chaser` gira in avanti fino alla direzione del primo. */
export function chaseResult(o: readonly number[], m: IMove): number[] {
  const g = awakeGroups(o, -1).find((x) => x.members.includes(m.pos));
  const o1 = g ? rotated(o, g.members, m.steps) : [...o];
  const run = runsOf(o1).find((r) => m.chaser! >= r.lo && m.chaser! <= r.hi)!;
  const members: number[] = [];
  for (let i = run.lo; i <= run.hi; i++) members.push(i);
  return rotated(o1, members, mod6(o1[m.pos] - o1[run.lo]));
}
/** Può usare l'Inseguimento adesso chi sta per muovere? (Una volta per giocatore; mai alla prima mossa; solo se non c'è già un sonno o una rabbia.) */
export function canChase(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.chase && !state.over && state.turn > 0 && !s.chaseUsed![state.current] && s.sleeper < 0 && (s.angry ?? -1) < 0;
}
/** Può iniziare l'Inseguimento proprio con quell'animale? Ogni animale riceve un solo effetto per partita. */
export function canChaseAnimal(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>, pos: number): boolean {
  return canChase(state) && !state.sleep!.slept.includes(pos);
}
/** Le mosse di Inseguimento (tutte, oppure solo quelle che iniziano con `pos` e, se dato, con `steps` scatti). */
export function chaseMoves(state: MoveCtx, pos?: number, steps?: number): IMove[] {
  const out: IMove[] = [];
  if (!canChase(state)) return out;
  for (const g of awakeGroups(state.o, -1)) {
    if (g.anchored || g.max < 1) continue;
    for (const a of g.members) {
      if ((pos !== undefined && a !== pos) || !canChaseAnimal(state, a)) continue;
      for (let s = 1; s <= g.max; s++) {
        if (steps !== undefined && s !== steps) continue;
        for (const c of chaseFollowers(rotated(state.o, g.members, s), a)) {
          const m: IMove = { pos: a, steps: s, chaser: c };
          if (!allZero(chaseResult(state.o, m))) out.push(m); // l'Inseguimento non può chiudere il totem
        }
      }
    }
  }
  return out;
}
/** Il divieto del Fuoco per ultimo vale adesso? (Vale se lascia almeno un'altra mossa: altrimenti tutte tornano permesse.) */
function fireRuleBinds(state: MoveCtx): boolean {
  return !!state.sleep?.fireLast && rotationMoves(state, true).length + sleepActions(state).length > 0;
}

/** Massimo di scatti del gruppo che contiene `pos` in questo momento (prima mossa: un solo scatto). */
export function sleepMaxSteps(state: MoveCtx, pos: number): number {
  const g = sleepGroupInfo(state.o, sleeperOf(state), pos);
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
  return !!s && !state.over && state.turn > 0 && !s.used[state.current] && s.sleeper < 0 && (s.angry ?? -1) < 0;
}

/** Variante Rabbia: può far arrabbiare un animale adesso chi sta per muovere? (Una volta per giocatore; mai alla prima mossa; solo se non c'è già un sonno o una rabbia.) */
export function canRage(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s?.rage && !state.over && state.turn > 0 && !s.rageUsed![state.current] && s.sleeper < 0 && (s.angry ?? -1) < 0;
}
/** Può far arrabbiare proprio quell'animale? Ogni animale riceve un solo effetto (sonno o rabbia) per partita, da chiunque. */
export function canRageAnimal(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>, pos: number): boolean {
  return canRage(state) && !state.sleep!.slept.includes(pos);
}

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

export function applySleepMove(state: IState, m: IMove): IState {
  const sl = state.sleep;
  if (!sl) throw new Error('Partita senza Sonno');
  if (state.over) throw new Error('Partita finita');
  const me = state.current;
  const other: 0 | 1 = me === 0 ? 1 : 0;
  const finish = (next: IState): IState => {
    if (next.over || sleepMoves(next).length > 0) return next;
    // chi dovrebbe muovere non ha mosse: salta il turno (l'animale che dorme si sveglia) e muove ancora chi ha appena mosso
    const skipper = next.current;
    const last = next.log[next.log.length - 1];
    const passed: IState = {
      ...next,
      current: me,
      turn: next.turn + 1,
      sleep: { ...next.sleep!, sleeper: -1, left: 0, ...(next.sleep!.rage ? { angry: -1 } : {}) },
      log: [...next.log.slice(0, -1), { ...last, skipped: skipper }],
    };
    // (non può succedere che non abbia mosse nemmeno chi ha appena mosso: con tutti svegli e il totem non finito c'è sempre una rotazione)
    return sleepMoves(passed).length > 0 ? passed : { ...passed, over: true, winner: me };
  };
  if (m.chaser !== undefined) {
    if (!chaseMoves(state, m.pos, m.steps).some((x) => x.chaser === m.chaser)) throw new Error(`Inseguimento non permesso: ${JSON.stringify(m)}`);
    const o = chaseResult(state.o, m);
    const done = allZero(o);
    const chaseUsed: [boolean, boolean] = me === 0 ? [true, sl.chaseUsed![1]] : [sl.chaseUsed![0], true];
    return finish({
      ...state,
      o,
      current: done ? me : other,
      turn: state.turn + 1,
      over: done,
      winner: done ? me : -1,
      sleep: { ...sl, chaseUsed, slept: [...sl.slept, m.pos], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'c'] },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: m.steps, chaser: m.chaser }, gluedBelow: false, gluedAbove: false, chase: { first: m.pos, chaser: m.chaser, steps: m.steps } }],
    });
  }
  if (m.steps === -1) {
    if (m.pos < 0 || m.pos >= state.o.length || !canRageAnimal(state, m.pos)) throw new Error(`Rabbia non permessa: ${JSON.stringify(m)}`);
    const n = state.o.length;
    // se è allineato con un vicino si stacca subito di uno scatto
    const glued = (m.pos > 0 && state.o[m.pos - 1] === state.o[m.pos]) || (m.pos < n - 1 && state.o[m.pos + 1] === state.o[m.pos]);
    const o = glued ? state.o.map((v, i) => (i === m.pos ? mod6(v + 1) : v)) : [...state.o];
    const rageUsed: [boolean, boolean] = me === 0 ? [true, sl.rageUsed![1]] : [sl.rageUsed![0], true];
    return finish({
      ...state,
      o,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, angry: m.pos, rageUsed, slept: [...sl.slept, m.pos], fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'r'] },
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
      sleep: { ...sl, sleeper: m.pos, left: 1, used, slept: [...sl.slept, m.pos], ...(sl.rage ? { fx: [...(sl.fx ?? sl.slept.map(() => 'z' as const)), 'z' as const] } : {}) },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: 0 }, gluedBelow: false, gluedAbove: false, sleep: m.pos }],
    });
  }
  const g = sleepGroupInfo(state.o, sl.sleeper, m.pos);
  if (!g || g.anchored || m.steps < 1 || m.steps > sleepMaxSteps(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  const o = rotated(state.o, g.members, m.steps);
  const done = allZero(o);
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
    current: done ? me : other,
    turn: state.turn + 1,
    over: done,
    winner: done ? me : -1,
    sleep: { ...sl, sleeper: left > 0 ? sl.sleeper : -1, left: Math.max(0, left), ...(sl.rage ? { angry: -1 } : {}) },
    log: [...state.log, { player: me, move: { pos: g.lo, steps: m.steps }, gluedBelow, gluedAbove, ...(broke !== undefined ? { broke } : {}) }],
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
  /** Variante Inseguimento: 1 = attiva; chi muove / chi non muove lo ha già usato. */
  cg: 0 | 1;
  cM: 0 | 1;
  cO: 0 | 1;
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
  // Rabbia: le rotazioni che chiudono un collegamento dell'animale arrabbiato si tengono da parte (permesse solo se non c'è altro)
  const angryHeld: { n: St; mv: IMove }[] = [];
  let any = false;
  eachMovable(st.o, st.sl, (lo, hi, max) => {
    for (let s = 1; s <= max; s++) {
      const r = st.o.slice();
      for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s);
      const n: St = { o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm, fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, cg: st.cg, cM: st.cO, cO: st.cM };
      if (st.fl && lo === 0 && r[0] === 0 && !allZero(r)) held.push({ n, mv: { pos: lo, steps: s } });
      else if (st.an >= 0 && closesAngryLink(st.o, r, st.an)) angryHeld.push({ n, mv: { pos: lo, steps: s } });
      else { any = true; cb(n, false, { pos: lo, steps: s }); }
    }
  });
  if (canSleepHere) for (let i = 0; i < st.o.length; i++) if (!(st.sm & (1 << i))) { any = true; cb({ o: st.o, sl: i, uM: st.uO, uO: 1, sm: st.sm | (1 << i), fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, cg: st.cg, cM: st.cO, cO: st.cM }, true, { pos: i, steps: 0 }); }
  if (canRageHere) for (let i = 0; i < st.o.length; i++) if (!(st.sm & (1 << i))) {
    any = true;
    const n = st.o.length;
    const glued = (i > 0 && st.o[i - 1] === st.o[i]) || (i < n - 1 && st.o[i + 1] === st.o[i]);
    const r = glued ? st.o.map((v, k) => (k === i ? mod6(v + 1) : v)) : st.o;
    cb({ o: r, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm | (1 << i), fl: st.fl, rg: 1, an: i, rM: st.rO, rO: 1, cg: st.cg, cM: st.cO, cO: st.cM }, true, { pos: i, steps: -1 });
  }
  if (st.cg === 1 && !st.cM && st.sl < 0 && st.an < 0) {
    // Inseguimento: un animale `a` gira di s scatti (regole normali), poi il gruppo `c` gira in avanti fino alla sua direzione
    eachMovable(st.o, -1, (lo, hi, max) => {
      for (let a = lo; a <= hi; a++) {
        if (st.sm & (1 << a)) continue;
        for (let sct = 1; sct <= max; sct++) {
          const o1 = st.o.slice();
          for (let j = lo; j <= hi; j++) o1[j] = mod6(o1[j] + sct);
          for (const c of chaseFollowers(o1, a)) {
            const o2 = o1.slice();
            const d = mod6(o1[a] - o1[c]);
            for (let j = c; j < o2.length && o1[j] === o1[c]; j++) o2[j] = mod6(o2[j] + d);
            if (allZero(o2)) continue; // l'Inseguimento non può chiudere il totem
            any = true;
            cb({ o: o2, sl: -1, uM: st.uO, uO: st.uM, sm: st.sm | (1 << a), fl: st.fl, rg: st.rg, an: -1, rM: st.rO, rO: st.rM, cg: 1, cM: st.cO, cO: 1 }, true, { pos: a, steps: sct, chaser: c });
          }
        }
      }
    });
  }
  if (!any) for (const h of angryHeld.length ? angryHeld : held) cb(h.n, false, h.mv);
}
/** Dopo una mossa l'animale che dormiva si è già svegliato (dura una sola mossa), quindi sl = −1 tranne dopo un'attivazione. */

const keyOf = (st: St): number => {
  let c = 0;
  for (let i = st.o.length - 1; i >= 0; i--) c = c * 6 + st.o[i];
  // quando nessuno ha più il sonno (né la rabbia), quali animali hanno ricevuto un effetto non conta più: stesse posizioni, stessa chiave
  const done = st.uM && st.uO && (!st.rg || (st.rM && st.rO)) && (!st.cg || (st.cM && st.cO));
  const base = ((c * 7 + st.sl + 1) * 4 + st.uM * 2 + st.uO) * 64 + (done ? 0 : st.sm);
  const k = st.rg ? ((base * 7 + st.an + 1) * 4 + st.rM * 2 + st.rO) * 2 + 1 : base * 2;
  return k * 5 + (st.cg ? 1 + st.cM * 2 + st.cO : 0);
};
const memo = new Map<number, number>(); // plies·2 + (1 se chi muove vince)

/**
 * Ha mosse chi muove in `st`? Senza generarle: può addormentare (se non l'ha già fatto e nessuno dorme), oppure sopra l'animale che dorme
 * c'è un gruppo libero, oppure c'è un blocco sveglio non a 0 (il suo gruppo non è ancorato al Fuoco, quindi ha almeno uno scatto).
 */
function hasMoves(st: St): boolean {
  if (st.sl < 0 && st.an < 0) {
    const free = st.sm !== (1 << st.o.length) - 1; // c'è ancora un animale che non ha ricevuto nessun effetto
    if (free && (!st.uM || (st.rg === 1 && !st.rM))) return true;
  }
  if (st.sl >= 0 && st.sl < st.o.length - 1) return true; // sopra chi dorme c'è un gruppo libero (senza Fuoco): ha sempre scatti
  for (let i = 0; i < st.o.length; i++) if (i !== st.sl && st.o[i] !== 0) return true;
  return false;
}
/** Se chi deve muovere in `n` non ha mosse salta il turno: l'animale che dormiva si sveglia e muove ancora chi ha appena mosso. */
const passed = (n: St): St => ({ o: n.o, sl: -1, uM: n.uO, uO: n.uM, sm: n.sm, fl: n.fl, rg: n.rg, an: -1, rM: n.rO, rO: n.rM, cg: n.cg, cM: n.cO, cO: n.cM });

/** Esito (dal punto di vista di chi ha appena mosso e ha lasciato `n`) con il salto del turno incluso. */
function after(n: St): { win: boolean; plies: number } {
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
  return { o: [...state.o], sl: sl.sleeper, uM: sl.used[state.current] ? 1 : 0, uO: sl.used[state.current === 0 ? 1 : 0] ? 1 : 0, sm: sl.slept.reduce((m, p) => m | (1 << p), 0), fl: sl.fireLast ? 1 : 0, rg: sl.rage ? 1 : 0, an: sl.angry ?? -1, rM: sl.rageUsed?.[state.current] ? 1 : 0, rO: sl.rageUsed?.[state.current === 0 ? 1 : 0] ? 1 : 0, cg: sl.chase ? 1 : 0, cM: sl.chaseUsed?.[state.current] ? 1 : 0, cO: sl.chaseUsed?.[state.current === 0 ? 1 : 0] ? 1 : 0 };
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
  if (allZero(n.o)) return true;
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
  if (allZero(n.o)) return false;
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
  const rots = all.filter((m) => isRot(m));
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const st = stOf(state);
  let depth: number = BOT_DEPTH[Math.min(level, BOT_DEPTH.length - 1)];
  if (depth >= 99 && st.rg) depth = RAGE_MAESTRO_DEPTH;
  const evalNext = (m: IMove) => {
    let res: St | null = null;
    succ(st, true, (n, _s, mv) => {
      if (mv.pos === m.pos && mv.steps === m.steps && mv.chaser === m.chaser) res = n;
    });
    return res as unknown as St;
  };
  const next = all.map((m) => ({ m, n: evalNext(m) }));
  const finishing = next.filter((x) => allZero(x.n.o));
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
    const sleepy = all.filter((m) => !isRot(m));
    if (sleepy.length && rots.length && rand() < 0.08) return pick(sleepy);
    return pick(rots.length ? rots : all);
  }
  const winning = next.filter((x) => settles(x.n, depth));
  if (winning.length) return pick(winning).m;
  const safe = next.filter((x) => !leaves(x.n, depth));
  if (safe.length) {
    // il sonno è una risorsa unica: a questi livelli lo si usa quando serve (vittoria forzata, o l'unica via per non perdere),
    // non a caso; ogni tanto, per varietà, anche senza un motivo preciso (Medio e Difficile molto di rado)
    const safeRots = safe.filter((x) => isRot(x.m));
    const sleepy = safe.filter((x) => !isRot(x.m));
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
    if (mv.pos === m.pos && mv.steps === m.steps && mv.chaser === m.chaser) res = n;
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
  const finishing = next.filter((x) => allZero(x.n.o));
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
        const rots = win.filter((x) => isRot(x.m));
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
  const safeRots = safe.filter((x) => isRot(x.m));
  const specials = safe.filter((x) => !isRot(x.m));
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
  const winning = info.filter((x) => allZero(x.n.o) || settles(x.n, depth));
  const same = (a: IMove, b: IMove) => a.pos === b.pos && a.steps === b.steps && a.chaser === b.chaser;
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
