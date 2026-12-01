/**
 * Variante «Speed con effetti» (misure: scratchpad `speedfx2.cpp`, SWAP=1 LAP2=1 PICK=SC).
 *
 * Regole di Speed (laps.ts con `speed`): due giri, nessun limite di scatti, nel primo giro TUTTE le teste si fermano davanti al Fuoco
 * (avanzamento 6), dove si sciolgono e ripartono da sole; apertura a teste singole fino a 5; allineamento con un vicino davanti; la base
 * si ferma al Fuoco a 6 e a 12; vince chi porta l'ultima testa a 12. In più:
 * - ogni giocatore parte con un SONNO, che si può usare solo dopo che il primo giro è chiuso (tutte le teste davanti al Fuoco o oltre);
 * - chi chiude il primo giro sceglie: tiene il Sonno oppure lo scambia con l'INSEGUIMENTO;
 * - ogni effetto si usa una volta, al posto di una mossa, mai mentre un animale dorme:
 *   Sonno: l'animale non c'è per la mossa dell'avversario (divide il totem; sopra di lui nessun limite dal basso), poi si sveglia;
 *   Inseguimento: una testa non arrivata gira da sola di quanti scatti vuole (fino all'arrivo), poi una testa sopra di lei non arrivata
 *   (obbligatoria se c'è) gira da sola;
 * - completare il totem è valido anche con un animale addormentato; chi non ha mosse salta il turno.
 *
 * Nello stato: `sleep.sfx` = true (con `speed` e `laps`), `used[p]` = p non ha (più) il Sonno, `chaseUsed[p]` = p non ha (più)
 * l'Inseguimento, `swapped[p]` = p ha scambiato il Sonno, `closed` = primo giro chiuso, `pick` = chi deve scegliere il premio.
 * La scelta è una mossa (`steps` −6, `to` 0 = tiene il Sonno, 1 = Inseguimento) di chi ha appena chiuso il giro.
 */
import type { IMove, IState, SleepState } from './model';
import { ARRIVAL, LAP_STEPS, lapsFinished, lapsOpening, progressOfState, splitProgress } from './laps';
import { mixGroupAt, mixGroups, mixLocks } from './mix';

const FIRE = LAP_STEPS;
export const PICK_STEPS = -6;
export const CHASE_STEPS = -4;

/** Primo giro chiuso: tutte le teste davanti al Fuoco o oltre. */
export const sfxClosed = (c: readonly number[]): boolean => !lapsOpening(c) && c.every((x) => x >= FIRE);

/** Gruppi di Speed con l'animale che dorme come muro. */
export const sfxGroups = (c: readonly number[], sleeper = -1) => mixGroups(c, sleeper, true);
export const sfxGroupAt = (c: readonly number[], sleeper: number, pos: number) => mixGroupAt(c, sleeper, pos, true);
export const sfxLocks = (c: readonly number[], sleeper = -1): boolean[] => mixLocks(c, sleeper);

/** Le teste che l'inseguitore in `pos` può inseguire: quelle sopra di lui non ancora arrivate. */
export const sfxChaseTargets = (c: readonly number[], pos: number): number[] => c.map((x, j) => (j > pos && x < ARRIVAL ? j : -1)).filter((j) => j >= 0);

/** Effetti di chi muove: 0 nessuno, 1 Sonno, 2 Inseguimento. */
const ownOf = (sl: SleepState, p: 0 | 1): 0 | 1 | 2 => (!sl.used[p] ? 1 : !sl.chaseUsed?.[p] ? 2 : 0);

// ───────────────────────────── Stato compatto ─────────────────────────────

/** Stato dal punto di vista di chi muove: avanzamento, animale che dorme, effetti propri e dell'avversario (0, 1 Sonno, 2 Inseguimento). */
export interface SfxSt {
  c: number[];
  sl: number;
  own: 0 | 1 | 2;
  opp: 0 | 1 | 2;
  closed: boolean;
}
interface Next {
  move: IMove;
  /** Stato dopo la mossa, dal punto di vista dell'avversario (con la scelta del premio: per ciascuna scelta). */
  st: SfxSt;
  done: boolean;
  /** Mossa che chiude il primo giro: `st` vale per la scelta «Inseguimento», `stKeep` per «tiene il Sonno». */
  stKeep?: SfxSt;
}

const hasMoves = (s: SfxSt): boolean => (s.closed && s.sl < 0 && s.own > 0) || s.c.some((x, i) => i !== s.sl && x < ARRIVAL);
const passed = (s: SfxSt): SfxSt => ({ c: s.c, sl: -1, own: s.opp, opp: s.own, closed: s.closed });

/** Tutte le mosse (senza la scelta del premio, che è dentro la mossa che chiude il giro). */
export function sfxNexts(s: SfxSt): Next[] {
  const out: Next[] = [];
  for (const g of sfxGroups(s.c, s.sl)) {
    for (let k = 1; k <= g.max; k++) {
      const c2 = s.c.map((x, i) => (i >= g.lo && i <= g.hi ? x + k : x));
      const move = { pos: g.lo, steps: k };
      if (lapsFinished(c2)) {
        out.push({ move, st: { c: c2, sl: -1, own: s.opp, opp: s.own, closed: true }, done: true });
        continue;
      }
      if (!s.closed && sfxClosed(c2)) {
        // chi chiude sceglie: tiene il Sonno (1) o lo scambia con l'Inseguimento (2); prima della chiusura nessuno ha usato effetti
        out.push({ move, st: { c: c2, sl: -1, own: s.opp, opp: 2, closed: true }, stKeep: { c: c2, sl: -1, own: s.opp, opp: 1, closed: true }, done: false });
        continue;
      }
      out.push({ move, st: { c: c2, sl: -1, own: s.opp, opp: s.own, closed: s.closed }, done: false });
    }
  }
  if (!s.closed || s.sl >= 0) return out;
  if (s.own === 1) for (let i = 0; i < s.c.length; i++) out.push({ move: { pos: i, steps: 0 }, st: { c: s.c, sl: i, own: s.opp, opp: 0, closed: true }, done: false });
  if (s.own === 2) {
    const n = s.c.length;
    for (let i = 0; i < n; i++) {
      if (s.c[i] >= ARRIVAL) continue;
      const tg = sfxChaseTargets(s.c, i);
      for (let r0 = 1; r0 <= ARRIVAL - s.c[i]; r0++) {
        const push = (j: number, r1: number) => {
          const c2 = s.c.map((x, q) => (q === i ? x + r0 : q === j ? x + r1 : x));
          out.push({ move: { pos: i, steps: CHASE_STEPS, to: j, r: [r0, j >= 0 ? r1 : 0] }, st: { c: c2, sl: -1, own: s.opp, opp: 0, closed: true }, done: lapsFinished(c2) });
        };
        if (!tg.length) push(-1, 0);
        else for (const j of tg) for (let r1 = 1; r1 <= ARRIVAL - s.c[j]; r1++) push(j, r1);
      }
    }
  }
  return out;
}

// ───────────────────────────── Solutore esatto ─────────────────────────────
// Prima della chiusura gli effetti non si usano e tutti e due hanno il Sonno: lo stato è solo l'avanzamento (13^n).
// Dopo la chiusura ogni testa è tra 6 e 12: avanzamento (7^n) × animale che dorme (n + 1) × effetti (3 × 3).

const tables = new Map<number, { preW: Int8Array; preP: Int16Array; postW: Int8Array; postP: Int16Array }>();
function tableFor(n: number) {
  let t = tables.get(n);
  if (!t) {
    const pre = 13 ** n;
    const post = 7 ** n * (n + 1) * 9;
    t = { preW: new Int8Array(pre).fill(-1), preP: new Int16Array(pre), postW: new Int8Array(post).fill(-1), postP: new Int16Array(post) };
    tables.set(n, t);
  }
  return t;
}
export const clearSfxMemo = (): void => tables.clear();

export interface SfxValue {
  win: boolean;
  plies: number;
}
const keyOf = (s: SfxSt): number => {
  const n = s.c.length;
  if (!s.closed) {
    let k = 0;
    for (let i = n - 1; i >= 0; i--) k = k * 13 + s.c[i];
    return k;
  }
  let k = 0;
  for (let i = n - 1; i >= 0; i--) k = k * 7 + (s.c[i] - FIRE);
  return (k * (n + 1) + (s.sl + 1)) * 9 + s.own * 3 + s.opp;
};

/** Valore, per chi l'ha giocata, della mossa che porta in `st` (tocca all'avversario; se non ha mosse salta il turno). */
function valueOfState(st: SfxSt): SfxValue {
  if (!hasMoves(st)) {
    const v = sfxSolve(passed(st));
    return { win: v.win, plies: v.plies + 2 };
  }
  const v = sfxSolve(st);
  return { win: !v.win, plies: v.plies + 1 };
}
const better = (a: SfxValue, b: SfxValue): SfxValue => (a.win !== b.win ? (a.win ? a : b) : a.win ? (a.plies <= b.plies ? a : b) : a.plies >= b.plies ? a : b);

/** Valore di una mossa per chi la gioca (con la scelta migliore del premio, se chiude il giro). */
export function sfxValueAfter(nx: Next): SfxValue {
  if (nx.done) return { win: true, plies: 1 };
  const v = valueOfState(nx.st);
  return nx.stKeep ? better(v, valueOfState(nx.stKeep)) : v;
}

/** Valore esatto per chi deve muovere. */
export function sfxSolve(s: SfxSt): SfxValue {
  const t = tableFor(s.c.length);
  const k = keyOf(s);
  const W = s.closed ? t.postW : t.preW;
  const P = s.closed ? t.postP : t.preP;
  if (W[k] >= 0) return { win: W[k] === 1, plies: P[k] };
  let best: SfxValue | null = null;
  for (const nx of sfxNexts(s)) {
    const v = sfxValueAfter(nx);
    best = best ? better(best, v) : v;
    if (v.win && v.plies === 1) break;
  }
  const r = best ?? { win: false, plies: 0 };
  W[k] = r.win ? 1 : 0;
  P[k] = r.plies;
  return r;
}

// ───────────────────────────── Bot ─────────────────────────────

/** Errori dei bot (Facile, Medio, Difficile, Maestro), come nei Due giri e nel Mix. */
export const SFX_BOT_ERRORS = [0.7, 0.35, 0.15, 0.04] as const;

/** Scelta del premio per chi ha appena chiuso il giro: 0 tiene il Sonno, 1 Inseguimento. */
function botPick(s: SfxSt, level: number, rand: () => number): IMove {
  const err = SFX_BOT_ERRORS[Math.max(0, Math.min(level, 3))];
  // `s` è dal punto di vista dell'avversario (tocca a lui dopo la scelta)
  const keep = valueOfState({ ...s, opp: 1 });
  const chase = valueOfState({ ...s, opp: 2 });
  const choice = rand() < err ? (rand() < 0.5 ? 0 : 1) : better(keep, chase) === keep ? 0 : 1;
  return { pos: 0, steps: PICK_STEPS, to: choice };
}

export function sfxBotMove(state: IState, level: number, rand: () => number): IMove {
  const sl = state.sleep!;
  if (sl.pick !== undefined) {
    const c = progressOfState(state);
    const me = state.current;
    return botPick({ c, sl: -1, own: ownOf(sl, me === 0 ? 1 : 0), opp: 1, closed: true }, level, rand);
  }
  const s = sfxStOf(state);
  const all = sfxNexts(s);
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  const finishing = all.filter((nx) => nx.done);
  if (finishing.length) return pick(finishing).move;
  const err = SFX_BOT_ERRORS[Math.max(0, Math.min(level, 3))];
  if (!(level >= 3 && state.turn === 0) && rand() < err) {
    const gives = (nx: Next) => hasMoves(nx.st) && sfxNexts(nx.st).some((r) => r.done);
    const plausible = all.filter((nx) => !gives(nx));
    return pick(plausible.length ? plausible : all).move;
  }
  const vals = all.map(sfxValueAfter);
  const win = all.filter((_, i) => vals[i].win);
  if (win.length) return pick(win).move;
  const far = Math.max(...vals.map((v) => v.plies));
  return pick(all.filter((_, i) => vals[i].plies === far)).move;
}

// ───────────────────────────── Stato della partita ─────────────────────────────

export const sfxStOf = (state: IState): SfxSt => {
  const sl = state.sleep!;
  const me = state.current;
  return { c: progressOfState(state), sl: sl.sleeper, own: ownOf(sl, me), opp: ownOf(sl, me === 0 ? 1 : 0), closed: !!sl.closed };
};

/** Mosse legali (con la scelta del premio quando tocca). */
export function sfxMoves(state: IState): IMove[] {
  if (state.over) return [];
  if (state.sleep!.pick !== undefined) return [{ pos: 0, steps: PICK_STEPS, to: 0 }, { pos: 0, steps: PICK_STEPS, to: 1 }];
  return sfxNexts(sfxStOf(state)).map((nx) => nx.move);
}

/** Applica una mossa di una partita Speed con effetti. */
export function applySfxMove(state: IState, sl: SleepState, m: IMove): IState {
  const me = state.current;
  const other: 0 | 1 = me === 0 ? 1 : 0;
  const c = progressOfState(state);
  const n = c.length;
  if (sl.pick !== undefined) {
    if (m.steps !== PICK_STEPS || (m.to !== 0 && m.to !== 1)) throw new Error(`Scelta del premio attesa: ${JSON.stringify(m)}`);
    const swap = m.to === 1;
    const used: [boolean, boolean] = swap ? (me === 0 ? [true, sl.used[1]] : [sl.used[0], true]) : sl.used;
    const chaseUsed: [boolean, boolean] = swap ? (me === 0 ? [false, sl.chaseUsed![1]] : [sl.chaseUsed![0], false]) : sl.chaseUsed!;
    const swapped: [boolean, boolean] = swap ? (me === 0 ? [true, !!sl.swapped?.[1]] : [!!sl.swapped?.[0], true]) : (sl.swapped ?? [false, false]);
    const { pick: _pick, ...rest } = sl;
    void _pick;
    return finish(state, {
      ...state,
      current: other,
      turn: state.turn + 1,
      sleep: { ...rest, used, chaseUsed, swapped },
      log: [...state.log, { player: me, move: { pos: 0, steps: PICK_STEPS, to: m.to }, gluedBelow: false, gluedAbove: false, pick: swap ? 'chase' : 'sleep' }],
    });
  }
  const s = sfxStOf(state);
  if (m.steps === 0) {
    if (!s.closed || s.sl >= 0 || s.own !== 1 || m.pos < 0 || m.pos >= n) throw new Error(`Sonno non permesso: ${JSON.stringify(m)}`);
    const used: [boolean, boolean] = me === 0 ? [true, sl.used[1]] : [sl.used[0], true];
    return finish(state, {
      ...state,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, sleeper: m.pos, left: 1, used, slept: [...sl.slept, m.pos] },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: 0 }, gluedBelow: false, gluedAbove: false, sleep: m.pos }],
    });
  }
  if (m.steps === CHASE_STEPS) {
    const i = m.pos;
    const j = m.to ?? -1;
    const r = m.r ?? [0, 0];
    const tg = s.closed && s.sl < 0 && s.own === 2 && i >= 0 && i < n && c[i] < ARRIVAL ? sfxChaseTargets(c, i) : null;
    const ok = (x: number, max: number) => Number.isInteger(x) && x >= 1 && x <= max;
    if (!tg || !ok(r[0], ARRIVAL - c[i]) || (tg.length ? !tg.includes(j) || !ok(r[1], ARRIVAL - c[j]) : j !== -1)) throw new Error(`Inseguimento non permesso: ${JSON.stringify(m)}`);
    const c2 = c.map((x, q) => (q === i ? x + r[0] : q === j ? x + r[1] : x));
    const { o, laps } = splitProgress(c2);
    const done = lapsFinished(c2);
    const chaseUsed: [boolean, boolean] = me === 0 ? [true, sl.chaseUsed![1]] : [sl.chaseUsed![0], true];
    return finish(state, {
      o,
      current: done ? me : other,
      turn: state.turn + 1,
      over: done,
      winner: done ? me : -1,
      sleep: { ...sl, laps, chaseUsed },
      log: [...state.log, { player: me, move: { pos: i, steps: CHASE_STEPS, to: j, r: [r[0], j >= 0 ? r[1] : 0] }, gluedBelow: false, gluedAbove: false, chase: { first: i, second: j, r: [r[0], j >= 0 ? r[1] : 0] } }],
    });
  }
  const g = sfxGroupAt(c, sl.sleeper, m.pos);
  if (!g || g.anchored || m.steps < 1 || m.steps > g.max) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
  const c2 = c.map((x, i) => (g.members.includes(i) ? x + m.steps : x));
  const { o, laps } = splitProgress(c2);
  const done = lapsFinished(c2);
  const closes = !sl.closed && !done && sfxClosed(c2);
  const lb = sfxLocks(c, sl.sleeper);
  const la = sfxLocks(c2, sl.sleeper);
  const gluedBelow = la[g.lo] && !lb[g.lo];
  const gluedAbove = g.hi < n - 1 && la[g.hi + 1] && !lb[g.hi + 1];
  const next: IState = {
    o,
    // chi chiude il primo giro resta di turno per scegliere il premio
    current: done || closes ? me : other,
    turn: state.turn + 1,
    over: done,
    winner: done ? me : -1,
    sleep: { ...sl, laps, sleeper: -1, left: 0, ...(closes ? { closed: true, pick: me } : {}) },
    log: [...state.log, { player: me, move: { pos: g.lo, steps: m.steps }, gluedBelow, gluedAbove, ...(closes ? { closeLap: true } : {}) }],
  };
  return closes ? next : finish(state, next);
}

/** Chi deve muovere non ha mosse: salta il turno (l'animale che dorme si sveglia) e muove di nuovo chi ha appena mosso. */
function finish(prev: IState, next: IState): IState {
  if (next.over) return next;
  if (hasMoves(sfxStOf(next))) return next;
  const last = next.log[next.log.length - 1];
  return { ...next, current: prev.current, turn: next.turn + 1, sleep: { ...next.sleep!, sleeper: -1, left: 0 }, log: [...next.log.slice(0, -1), { ...last, skipped: next.current }] };
}
