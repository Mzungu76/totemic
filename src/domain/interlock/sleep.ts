/**
 * Variante «Sonno» (opzionale alla creazione della partita). Una volta per giocatore e per partita, al posto della rotazione, si
 * addormenta un animale a scelta (anche allineato). L'animale dorme durante la sola mossa dell'avversario: è congelato e con lui resta
 * fermo tutto il gruppo di blocchi incollati a lui; non si allinea con nessuno: i vicini non possono raggiungere il suo orientamento (si
 * fermano un passo prima) e nulla si allinea attraverso di lui (il Fuoco compreso). Si risveglia a inizio turno di chi l'ha addormentato.
 * Finché un animale dorme nessuno può addormentarne un altro. Il totem è finito quando TUTTI i blocchi sono allineati (anche se uno dorme).
 * Chi non ha mosse legali SALTA IL TURNO (l'animale che dorme si sveglia e muove ancora chi ha appena mosso). Come nel Classico la
 * prima mossa della partita è una rotazione di un solo scatto (niente sonno al primo turno).
 * Misure e motivazioni: docs/modalita-advanced.md, scripts/lab/sleepLab.ts (WALL=1).
 *
 * Una mossa è un IMove: `steps` ≥ 1 = rotazione del gruppo che contiene `pos`; `steps` 0 = addormenta il blocco `pos`.
 */
import { mod6 } from '../model/orientation';
import { firstMoveSteps, type IMove, type IState, type SleepState } from './model';

export const NO_SLEEP: SleepState = { sleeper: -1, left: 0, used: [false, false] };
export const withSleep = (g: IState): IState => ({ ...g, sleep: { sleeper: -1, left: 0, used: [false, false] } });
export const isSleepMove = (m: IMove): boolean => m.steps === 0;

/** Un gruppo di blocchi incollati tra loro (come nel Classico); con il Sonno quello che contiene chi dorme è `frozen`. */
export interface AwakeGroup {
  members: number[];
  lo: number;
  hi: number;
  /** Posizione del blocco sotto il gruppo (−1 = il Fuoco). */
  belowIdx: number;
  /** Posizione del blocco sopra il gruppo (−1 = nessuno, in cima). */
  aboveIdx: number;
  /** Scatti per allinearsi al blocco sotto e a quello sopra (Infinity se non c'è). */
  below: number;
  above: number;
  max: number;
  anchored: boolean;
  /** Contiene l'animale che dorme: resta fermo. */
  frozen: boolean;
  /** Fermo perché un vicino è l'animale che dorme (o è incollato a lui) e non si può raggiungere il suo orientamento. */
  blocked: boolean;
}

/**
 * Tutti i gruppi incollati (anche quello congelato). Chi dorme non si allinea con nessuno: il gruppo vicino a lui (o incollato a lui)
 * non può raggiungere il suo orientamento, quindi si ferma un passo prima. Senza animale che dorme è il Classico.
 */
export function allGroups(o: readonly number[], sleeper: number): AwakeGroup[] {
  const n = o.length;
  const runs: { lo: number; hi: number; frozen: boolean }[] = [];
  for (let lo = 0; lo < n; ) {
    let hi = lo;
    while (hi + 1 < n && o[hi + 1] === o[lo]) hi++;
    runs.push({ lo, hi, frozen: sleeper >= lo && sleeper <= hi });
    lo = hi + 1;
  }
  return runs.map((r, k) => {
    const anchored = r.lo === 0 && o[0] === 0;
    const belowIdx = r.lo - 1; // −1 = il Fuoco
    const aboveIdx = r.hi < n - 1 ? r.hi + 1 : -1;
    const frozenBelow = k > 0 && runs[k - 1].frozen;
    const frozenAbove = k < runs.length - 1 && runs[k + 1].frozen;
    const below = mod6((belowIdx < 0 ? 0 : o[belowIdx]) - o[r.lo]);
    const above = aboveIdx < 0 ? Infinity : mod6(o[aboveIdx] - o[r.hi]);
    const limit = Math.min(below - (frozenBelow ? 1 : 0), above - (frozenAbove ? 1 : 0), 5);
    const max = r.frozen || anchored ? 0 : Math.max(0, limit);
    return {
      members: Array.from({ length: r.hi - r.lo + 1 }, (_, i) => r.lo + i),
      lo: r.lo,
      hi: r.hi,
      belowIdx,
      aboveIdx,
      below: anchored ? 0 : below,
      above,
      max,
      anchored,
      frozen: r.frozen,
      blocked: !r.frozen && !anchored && max === 0,
    };
  });
}

/** Solo i gruppi che si possono muovere. */
export const awakeGroups = (o: readonly number[], sleeper: number): AwakeGroup[] => allGroups(o, sleeper).filter((g) => !g.frozen);

export function sleepGroupInfo(o: readonly number[], sleeper: number, pos: number): AwakeGroup | null {
  return allGroups(o, sleeper).find((g) => g.members.includes(pos)) ?? null;
}

const sleeperOf = (s: Pick<IState, 'sleep'>) => s.sleep?.sleeper ?? -1;

/** Massimo di scatti del gruppo che contiene `pos` in questo momento (prima mossa: un solo scatto). */
export function sleepMaxSteps(state: Pick<IState, 'o' | 'turn' | 'sleep'>, pos: number): number {
  const g = sleepGroupInfo(state.o, sleeperOf(state), pos);
  if (!g) return 0;
  return state.turn === 0 ? Math.min(g.max, firstMoveSteps(state.o.length)) : g.max;
}

/** Collari dorati da disegnare: i legami veri (blocchi vicini uguali); chi dorme resta incollato ai suoi vicini uguali. */
export function sleepLocked(o: readonly number[]): boolean[] {
  return o.map((v, i) => (i === 0 ? v === 0 : v === o[i - 1]));
}

/** Può addormentare un animale adesso chi sta per muovere? */
export function canSleep(state: Pick<IState, 'turn' | 'current' | 'over' | 'sleep'>): boolean {
  const s = state.sleep;
  return !!s && !state.over && state.turn > 0 && !s.used[state.current] && s.sleeper < 0;
}

export function sleepMoves(state: Pick<IState, 'o' | 'turn' | 'current' | 'over' | 'sleep'>): IMove[] {
  const out: IMove[] = [];
  for (const g of awakeGroups(state.o, sleeperOf(state))) {
    const max = state.turn === 0 ? Math.min(g.max, firstMoveSteps(state.o.length)) : g.max;
    for (let s = 1; s <= max; s++) out.push({ pos: g.lo, steps: s });
  }
  if (canSleep(state)) for (let i = 0; i < state.o.length; i++) out.push({ pos: i, steps: 0 });
  return out;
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
      sleep: { sleeper: -1, left: 0, used: next.sleep!.used },
      log: [...next.log.slice(0, -1), { ...last, skipped: skipper }],
    };
    // (non può succedere che non abbia mosse nemmeno chi ha appena mosso: con tutti svegli e il totem non finito c'è sempre una rotazione)
    return sleepMoves(passed).length > 0 ? passed : { ...passed, over: true, winner: me };
  };
  if (m.steps === 0) {
    if (!canSleep(state) || m.pos < 0 || m.pos >= state.o.length) throw new Error(`Sonno non permesso: ${JSON.stringify(m)}`);
    const used: [boolean, boolean] = me === 0 ? [true, sl.used[1]] : [sl.used[0], true];
    return finish({
      ...state,
      current: other,
      turn: state.turn + 1,
      sleep: { sleeper: m.pos, left: 1, used },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: 0 }, gluedBelow: false, gluedAbove: false, sleep: m.pos }],
    });
  }
  const g = sleepGroupInfo(state.o, sl.sleeper, m.pos);
  if (!g || g.anchored || m.steps < 1 || m.steps > sleepMaxSteps(state, m.pos)) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  const o = rotated(state.o, g.members, m.steps);
  const done = allZero(o);
  const nowOrient = o[g.lo];
  const gluedBelow = nowOrient === (g.belowIdx < 0 ? 0 : o[g.belowIdx]);
  const gluedAbove = g.aboveIdx >= 0 && nowOrient === o[g.aboveIdx];
  const left = sl.sleeper >= 0 ? sl.left - 1 : 0;
  const next: IState = {
    o,
    current: done ? me : other,
    turn: state.turn + 1,
    over: done,
    winner: done ? me : -1,
    sleep: { sleeper: left > 0 ? sl.sleeper : -1, left: Math.max(0, left), used: sl.used },
    log: [...state.log, { player: me, move: { pos: g.lo, steps: m.steps }, gluedBelow, gluedAbove }],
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
}

/** Gruppi che si muovono (lo..hi, scatti massimi), senza costruire oggetti: serve alla ricerca. Stesse regole di `allGroups`. */
function eachMovable(o: readonly number[], sl: number, cb: (lo: number, hi: number, max: number) => void) {
  const n = o.length;
  let sLo = -1;
  let sHi = -1;
  if (sl >= 0) {
    sLo = sl;
    while (sLo > 0 && o[sLo - 1] === o[sl]) sLo--;
    sHi = sl;
    while (sHi < n - 1 && o[sHi + 1] === o[sl]) sHi++;
  }
  for (let lo = 0; lo < n; ) {
    const v = o[lo];
    let hi = lo;
    while (hi + 1 < n && o[hi + 1] === v) hi++;
    if (lo !== sLo && !(lo === 0 && v === 0)) {
      const below = mod6((lo === 0 ? 0 : o[lo - 1]) - v) - (sl >= 0 && lo - 1 === sHi ? 1 : 0);
      const above = (hi < n - 1 ? mod6(o[hi + 1] - v) : 99) - (sl >= 0 && hi + 1 === sLo ? 1 : 0);
      const max = Math.min(below, above, 5);
      if (max > 0) cb(lo, hi, max);
    }
    lo = hi + 1;
  }
}

function succ(st: St, canSleepNow: boolean, cb: (n: St, isSleep: boolean, mv: IMove) => void) {
  eachMovable(st.o, st.sl, (lo, hi, max) => {
    for (let s = 1; s <= max; s++) {
      const r = st.o.slice();
      for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + s);
      cb({ o: r, sl: -1, uM: st.uO, uO: st.uM }, false, { pos: lo, steps: s });
    }
  });
  if (canSleepNow && !st.uM && st.sl < 0) for (let i = 0; i < st.o.length; i++) cb({ o: st.o, sl: i, uM: st.uO, uO: 1 }, true, { pos: i, steps: 0 });
}
/** Dopo una mossa l'animale che dormiva si è già svegliato (dura una sola mossa), quindi sl = −1 tranne dopo un'attivazione. */

const keyOf = (st: St): number => {
  let c = 0;
  for (let i = st.o.length - 1; i >= 0; i--) c = c * 6 + st.o[i];
  return (c * 7 + st.sl + 1) * 4 + st.uM * 2 + st.uO;
};
const memo = new Map<number, number>(); // plies·2 + (1 se chi muove vince)

/** Ha mosse chi muove in `st`? Può addormentare (se non l'ha già fatto e nessuno dorme) oppure c'è un gruppo che si muove. */
function hasMoves(st: St): boolean {
  if (!st.uM && st.sl < 0) return true;
  let any = false;
  eachMovable(st.o, st.sl, () => {
    any = true;
  });
  return any;
}
/** Se chi deve muovere in `n` non ha mosse salta il turno: l'animale che dormiva si sveglia e muove ancora chi ha appena mosso. */
const passed = (n: St): St => ({ o: n.o, sl: -1, uM: n.uO, uO: n.uM });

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
  const k = keyOf(st) * 8 + st.o.length;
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
  return { o: [...state.o], sl: sl.sleeper, uM: sl.used[state.current] ? 1 : 0, uO: sl.used[state.current === 0 ? 1 : 0] ? 1 : 0 };
}

/** Chi deve muovere vince con gioco perfetto (Sonno compreso)? */
export function sleepMustWin(state: Pick<IState, 'o' | 'current' | 'sleep'>): boolean {
  return (solveSt(stOf(state)) & 1) === 1;
}

function forced(st: St, depth: number): boolean {
  if (allZero(st.o) || depth <= 0) return false;
  let w = false;
  succ(st, true, (n) => {
    if (!w && settles(n, depth)) w = true;
  });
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
  let any = false;
  let all = true;
  succ(st, true, (n) => {
    any = true;
    if (all && !leaves(n, depth)) all = false;
  });
  return any && all;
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

/** Mossa del bot (livelli 0–3 come nel Classico), con il Sonno tra le mosse possibili. */
export function botSleepMove(state: IState, level: number, rand: () => number): IMove {
  const all = sleepMoves(state);
  const rots = all.filter((m) => m.steps > 0);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const depth = BOT_DEPTH[Math.min(level, BOT_DEPTH.length - 1)];
  const st = stOf(state);
  const evalNext = (m: IMove) => {
    let res: St | null = null;
    succ(st, true, (n, _s, mv) => {
      if (mv.pos === m.pos && mv.steps === m.steps) res = n;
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
    const sleepy = all.filter((m) => m.steps === 0);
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
    const sleepy = safe.filter((x) => x.m.steps === 0);
    if (safeRots.length && sleepy.length && rand() < 0.03) return pick(sleepy).m;
    return pick(safeRots.length ? safeRots : safe).m;
  }
  // nessuna mossa sembra salvarsi entro il suo orizzonte: ritarda la sconfitta quanto riesce a vedere (come nel Classico)
  const dist = next.map((x) => lossDistance(x.n, depth - 1));
  const far = Math.max(...dist);
  return pick(next.filter((_, i) => dist[i] === far)).m;
}
