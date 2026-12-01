/**
 * Variante «Mix» (Due giri + passaggio con Sonno). Misure prima dell'implementazione: rapporto di analisi e scratchpad `mix.txt`.
 *
 * Come i Due giri (laps.ts): avanzamento 0..12 per testa, totem che parte allineato sul Fuoco, APERTURA a teste singole che non superano
 * il Fuoco (al massimo 5), prima mossa libera, 1–5 scatti per mossa, allineamento solo con un vicino CHE STA DAVANTI, arrivo a 12.
 * Differenze:
 * - Primo passaggio del Fuoco: una testa SOLA (base compresa) lo supera liberamente; un BLOCCO di teste allineate (2 o più) si ferma
 *   davanti al Fuoco (avanzamento 6). Davanti al Fuoco le teste non sono mai allineate tra loro: il blocco si scioglie e ogni testa
 *   riparte da sola.
 * - Chi porta l'ULTIMA testa oltre il Fuoco (tutte ad avanzamento 7 o più) vince il Sonno: una volta, al posto di una mossa, addormenta un
 *   animale. Per la mossa dell'avversario l'animale che dorme «non c'è»: divide il totem in due parti che non si allineano tra loro; il
 *   primo gruppo sopra di lui non ha limiti dal basso. Poi si sveglia e gli allineamenti si ricalcolano.
 * - Completare il totem (tutte le teste a 12) è valido anche se un animale dorme: vince chi completa.
 * - Chi non ha mosse salta il turno (l'animale che dorme si sveglia).
 *
 * Nello stato: `sleep.laps` (giri), `sleep.mix` = true, `sleep.used[p]` = il giocatore p NON ha (più) il Sonno, `sleep.won` = chi ha
 * vinto il passaggio, `sleep.sleeper` = animale che dorme.
 */
import type { IMove, IState, SleepState } from './model';
import { ARRIVAL, LAP_STEPS, lapsFinished, lapsOpening, progressOfState, splitProgress, type LapsGroup } from './laps';

const MAX_STEPS = 5;
const FIRE = LAP_STEPS;

/** Due teste vicine con lo stesso avanzamento sono allineate, tranne davanti al Fuoco (avanzamento 6), dove i blocchi si sciolgono. */
export const mixGlued = (a: number, b: number): boolean => a === b && a !== FIRE;
/** Tutte le teste hanno superato il Fuoco (il passaggio è avvenuto). */
export const allPast = (c: readonly number[]): boolean => c.every((x) => x > FIRE);

/** Gruppi che si possono scegliere; `sleeper` = animale che dorme (−1 nessuno). In apertura ogni testa è un gruppo a sé. */
export function mixGroups(c: readonly number[], sleeper = -1): LapsGroup[] {
  const n = c.length;
  const out: LapsGroup[] = [];
  if (lapsOpening(c)) {
    for (let i = 0; i < n; i++) if (i !== sleeper) out.push({ members: [i], lo: i, hi: i, below: Infinity, above: Infinity, max: Math.max(0, MAX_STEPS - c[i]), anchored: false });
    return out;
  }
  const segment = (a: number, b: number, fromBase: boolean) => {
    for (let lo = a; lo < b; ) {
      const v = c[lo];
      let hi = lo;
      while (hi + 1 < b && mixGlued(c[hi + 1], v)) hi++;
      const anchored = v === ARRIVAL;
      const block = hi > lo && v < FIRE;
      // sotto: per la base il Fuoco (a fine secondo giro, o a fine primo giro se è un blocco); per le altre teste il vicino solo se sta davanti
      const below = lo === a ? (fromBase ? (v >= FIRE ? ARRIVAL - v : block ? FIRE - v : Infinity) : Infinity) : c[lo - 1] > v ? c[lo - 1] - v : Infinity;
      const above = hi < b - 1 && c[hi + 1] > v ? c[hi + 1] - v : Infinity;
      const max = anchored ? 0 : Math.min(ARRIVAL - v, MAX_STEPS, below, above, block ? FIRE - v : Infinity);
      out.push({ members: Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), lo, hi, below: anchored ? 0 : below, above, max, anchored });
      lo = hi + 1;
    }
  };
  if (sleeper < 0) segment(0, n, true);
  else {
    if (sleeper > 0) segment(0, sleeper, true);
    if (sleeper < n - 1) segment(sleeper + 1, n, false);
  }
  return out;
}

export const mixGroupAt = (c: readonly number[], sleeper: number, pos: number): LapsGroup | null => mixGroups(c, sleeper).find((g) => g.members.includes(pos)) ?? null;

export function mixRotate(c: readonly number[], sleeper: number, pos: number, steps: number): number[] {
  const g = mixGroupAt(c, sleeper, pos);
  if (!g) return [...c];
  return c.map((x, i) => (g.members.includes(i) ? x + steps : x));
}

/** Collari: nessuno in apertura; davanti al Fuoco nessuno; mai con l'animale che dorme; la base è legata al Fuoco quando è arrivata. */
export function mixLocks(c: readonly number[], sleeper = -1): boolean[] {
  if (lapsOpening(c)) return c.map(() => false);
  return c.map((x, i) => (i === 0 ? x === ARRIVAL && sleeper !== 0 : i !== sleeper && i - 1 !== sleeper && mixGlued(x, c[i - 1])));
}

// ───────────────────────────── Stato compatto, solutore e bot ─────────────────────────────

/** av: 1 = chi muove ha il Sonno da usare, 2 = ce l'ha l'avversario, 0 = nessuno (non ancora vinto o già usato). */
export interface MixSt {
  c: number[];
  sl: number;
  av: 0 | 1 | 2;
}
interface Next {
  move: IMove;
  /** 1 = chi ha mosso ha completato il totem. */
  done: boolean;
  /** Stato dal punto di vista di chi deve muovere dopo. */
  st: MixSt;
}
const flip = (av: 0 | 1 | 2): 0 | 1 | 2 => (av === 1 ? 2 : av === 2 ? 1 : 0);

export function mixNexts(s: MixSt, first = false): Next[] {
  const out: Next[] = [];
  for (const g of mixGroups(s.c, s.sl)) {
    for (let k = 1; k <= g.max; k++) {
      const c2 = s.c.map((x, i) => (i >= g.lo && i <= g.hi ? x + k : x));
      const done = lapsFinished(c2);
      const pass = !allPast(s.c) && allPast(c2);
      out.push({ move: { pos: g.lo, steps: k }, done, st: { c: c2, sl: -1, av: pass ? 2 : flip(s.av) } });
    }
  }
  if (s.av === 1 && s.sl < 0 && !first) for (let i = 0; i < s.c.length; i++) out.push({ move: { pos: i, steps: 0 }, done: false, st: { c: [...s.c], sl: i, av: 0 } });
  return out;
}
/** Chi deve muovere in `s` non ha mosse: salta il turno, l'animale che dorme si sveglia e muove di nuovo l'altro. */
const passed = (s: MixSt): MixSt => ({ c: s.c, sl: -1, av: flip(s.av) });
/**
 * Chi deve muovere ha almeno una mossa? Senza generarle: il Sonno, oppure una testa sveglia non ancora arrivata (dopo l'apertura ogni
 * gruppo non arrivato ha almeno uno scatto: il vicino davanti, il Fuoco e l'arrivo distano almeno 1; in apertura una testa a 0 si muove).
 */
const hasMoves = (s: MixSt): boolean => (s.av === 1 && s.sl < 0) || s.c.some((x, i) => i !== s.sl && x < ARRIVAL);

const BASE = ARRIVAL + 1;
const POW = [1, BASE, BASE ** 2, BASE ** 3, BASE ** 4, BASE ** 5, BASE ** 6];
const tables = new Map<number, { win: Int8Array; plies: Int16Array; slept: Map<number, number> }>();
function tableFor(n: number) {
  let t = tables.get(n);
  if (!t) {
    const size = POW[n] * 3;
    t = { win: new Int8Array(size).fill(-1), plies: new Int16Array(size), slept: new Map() };
    tables.set(n, t);
  }
  return t;
}
const codeOf = (c: readonly number[]): number => {
  let k = 0;
  for (let i = c.length - 1; i >= 0; i--) k = k * BASE + c[i];
  return k;
};

export interface MixValue {
  win: boolean;
  plies: number;
}

// Solutore compatto: lo stato è il codice dell'avanzamento (cifre in base 13), chi dorme e chi ha il Sonno. Nessun oggetto per posizione.
const scratch: number[][] = Array.from({ length: 128 }, () => [0, 0, 0, 0, 0, 0]);
/** Esito per chi deve muovere, impacchettato: plies·2 + (1 se vince). */
function solveCode(n: number, code: number, sl: number, av: number, depth: number): number {
  const t = tableFor(n);
  if (sl < 0) {
    const k = code * 3 + av;
    if (t.win[k] >= 0) return t.plies[k] * 2 + t.win[k];
  } else {
    const hit = t.slept.get(code * 8 + sl);
    if (hit !== undefined) return hit;
  }
  if (depth >= scratch.length) scratch.push([0, 0, 0, 0, 0, 0]);
  const c = scratch[depth];
  let x = code;
  let opening = false;
  let past = true;
  for (let i = 0; i < n; i++) {
    c[i] = x % BASE;
    x = (x - c[i]) / BASE;
    if (c[i] === 0) opening = true;
    if (c[i] <= FIRE) past = false;
  }
  const full = POW[n] - 1; // tutte le cifre a 12
  let bestWin = Infinity;
  let worstLoss = 0;
  const flipAv = av === 1 ? 2 : av === 2 ? 1 : 0;
  // valuta la rotazione delle teste lo..hi di k scatti
  const rotate = (lo: number, hi: number, k: number) => {
    let add = 0;
    for (let j = lo; j <= hi; j++) add += POW[j];
    const child = code + add * k;
    if (child === full) {
      bestWin = 1;
      return;
    }
    let nowPast = past;
    if (!past) {
      nowPast = true;
      for (let j = 0; j < n; j++) if ((j >= lo && j <= hi ? c[j] + k : c[j]) <= FIRE) {
        nowPast = false;
        break;
      }
    }
    // dopo una rotazione l'avversario ha sempre una mossa (qualche testa non è arrivata)
    const r = solveCode(n, child, -1, !past && nowPast ? 2 : flipAv, depth + 1);
    const plies = (r >> 1) + 1;
    if (r & 1) worstLoss = Math.max(worstLoss, plies);
    else bestWin = Math.min(bestWin, plies);
  };
  if (opening) {
    for (let i = 0; i < n; i++) if (i !== sl) for (let k = 1; k <= MAX_STEPS - c[i]; k++) rotate(i, i, k);
  } else {
    const segment = (a: number, b: number, fromBase: boolean) => {
      for (let lo = a; lo < b; ) {
        const v = c[lo];
        let hi = lo;
        while (hi + 1 < b && c[hi + 1] === v && v !== FIRE) hi++;
        if (v !== ARRIVAL) {
          const block = hi > lo && v < FIRE;
          let mx = Math.min(ARRIVAL - v, MAX_STEPS);
          if (lo === a) {
            if (fromBase && block) mx = Math.min(mx, FIRE - v);
          } else if (c[lo - 1] > v) mx = Math.min(mx, c[lo - 1] - v);
          if (hi < b - 1 && c[hi + 1] > v) mx = Math.min(mx, c[hi + 1] - v);
          if (block) mx = Math.min(mx, FIRE - v);
          for (let k = 1; k <= mx; k++) rotate(lo, hi, k);
        }
        lo = hi + 1;
      }
    };
    if (sl < 0) segment(0, n, true);
    else {
      if (sl > 0) segment(0, sl, true);
      if (sl < n - 1) segment(sl + 1, n, false);
    }
  }
  if (av === 1 && sl < 0) {
    for (let i = 0; i < n; i++) {
      // Sonno: se l'avversario non ha mosse (tutte le teste sveglie arrivate) salta il turno e si muove di nuovo
      let oppMoves = false;
      for (let j = 0; j < n; j++) if (j !== i && c[j] < ARRIVAL) oppMoves = true;
      if (oppMoves) {
        const r = solveCode(n, code, i, 0, depth + 1);
        const plies = (r >> 1) + 1;
        if (r & 1) worstLoss = Math.max(worstLoss, plies);
        else bestWin = Math.min(bestWin, plies);
      } else {
        const r = solveCode(n, code, -1, 0, depth + 1);
        const plies = (r >> 1) + 2;
        if (r & 1) bestWin = Math.min(bestWin, plies);
        else worstLoss = Math.max(worstLoss, plies);
      }
    }
  }
  const packed = bestWin < Infinity ? bestWin * 2 + 1 : worstLoss * 2;
  if (sl < 0) {
    const k = code * 3 + av;
    t.win[k] = packed & 1;
    t.plies[k] = packed >> 1;
  } else t.slept.set(code * 8 + sl, packed);
  return packed;
}

/** Valore esatto per chi deve muovere in `s` (partita non finita). */
export function mixSolve(s: MixSt): MixValue {
  const r = solveCode(s.c.length, codeOf(s.c), s.sl, s.av, 0);
  return { win: (r & 1) === 1, plies: r >> 1 };
}
/** Esito per chi ha giocato la mossa che porta a `nx`. */
export function valueAfter(nx: Next): MixValue {
  if (nx.done) return { win: true, plies: 1 };
  if (!hasMoves(nx.st)) {
    const v = mixSolve(passed(nx.st));
    return { win: v.win, plies: v.plies + 2 };
  }
  const v = mixSolve(nx.st);
  return { win: !v.win, plies: v.plies + 1 };
}
export const clearMixMemo = (): void => tables.clear();

function forced(s: MixSt, d: number): boolean {
  if (d <= 0) return false;
  for (const nx of mixNexts(s)) if (settles(nx, d)) return true;
  return false;
}
function forcedLoss(s: MixSt, d: number): boolean {
  if (d <= 0) return false;
  const all = mixNexts(s);
  return all.length > 0 && all.every((nx) => leaves(nx, d));
}
/** Dopo la mossa `nx`, chi l'ha giocata forza la vittoria entro `d` mezzi turni? */
function settles(nx: Next, d: number): boolean {
  if (nx.done) return true;
  return hasMoves(nx.st) ? forcedLoss(nx.st, d - 1) : forced(passed(nx.st), d - 2);
}
/** La mossa `nx` perde entro `d` mezzi turni? */
function leaves(nx: Next, d: number): boolean {
  if (nx.done) return false;
  return hasMoves(nx.st) ? forced(nx.st, d - 1) : forcedLoss(passed(nx.st), d - 2);
}

const DEPTH = [1, 3, 5] as const;
export const MIX_MAESTRO_SLIP = 0.04;

/** Mossa del bot (livelli 0–3 come negli altri giochi: Facile, Medio, Difficile ricercano a 1/3/5 mezzi turni, il Maestro è esatto). */
export function mixBotMove(s: MixSt, level: number, rand: () => number, turn = 1): IMove {
  const all = mixNexts(s, turn === 0);
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  const finishing = all.filter((nx) => nx.done);
  if (finishing.length) return pick(finishing).move;
  if (level >= 3 && !(turn > 0 && rand() < MIX_MAESTRO_SLIP)) {
    const vals = all.map(valueAfter);
    const win = all.filter((_, i) => vals[i].win);
    if (win.length) return pick(win).move;
    const far = Math.max(...vals.map((v) => v.plies));
    return pick(all.filter((_, i) => vals[i].plies === far)).move;
  }
  const rots = all.filter((nx) => nx.move.steps > 0);
  const d = DEPTH[Math.min(level, 2)];
  if (d <= 1) {
    // a livello facile il Sonno si usa di rado e a caso
    const sleepy = all.filter((nx) => nx.move.steps === 0);
    return pick(sleepy.length && rand() < 0.08 ? sleepy : rots.length ? rots : all).move;
  }
  const winning = all.filter((nx) => settles(nx, d));
  if (winning.length) return pick(winning).move;
  const safe = all.filter((nx) => !leaves(nx, d));
  const safeRots = safe.filter((nx) => nx.move.steps > 0);
  return pick(safeRots.length ? safeRots : safe.length ? safe : all).move;
}

// ───────────────────────────── Stato della partita ─────────────────────────────

/** Stato compatto di una partita Mix, dal punto di vista di chi deve muovere. */
export function mixStOf(state: Pick<IState, 'o' | 'sleep' | 'current'>): MixSt {
  const sl = state.sleep!;
  const me = state.current;
  const other = me === 0 ? 1 : 0;
  const av: 0 | 1 | 2 = !sl.used[me] ? 1 : !sl.used[other] ? 2 : 0;
  return { c: progressOfState(state), sl: sl.sleeper, av };
}

/** Applica una mossa di una partita Mix: rotazione (steps ≥ 1) o Sonno (steps 0). Chi non ha mosse salta il turno. */
export function applyMixMove(state: IState, sl: SleepState, m: IMove): IState {
  const me = state.current;
  const other: 0 | 1 = me === 0 ? 1 : 0;
  const c = progressOfState(state);
  const n = c.length;
  let next: IState;
  if (m.steps === 0) {
    if (state.turn === 0 || sl.used[me] || sl.sleeper >= 0 || m.pos < 0 || m.pos >= n) throw new Error(`Sonno non permesso: ${JSON.stringify(m)}`);
    const used: [boolean, boolean] = me === 0 ? [true, sl.used[1]] : [sl.used[0], true];
    next = {
      ...state,
      current: other,
      turn: state.turn + 1,
      sleep: { ...sl, sleeper: m.pos, left: 1, used, slept: [...sl.slept, m.pos] },
      log: [...state.log, { player: me, move: { pos: m.pos, steps: 0 }, gluedBelow: false, gluedAbove: false, sleep: m.pos }],
    };
  } else {
    const g = mixGroupAt(c, sl.sleeper, m.pos);
    if (!g || g.anchored || m.steps < 1 || m.steps > g.max) throw new Error(`Mossa illegale: ${JSON.stringify(m)}`);
    const c2 = c.map((x, i) => (g.members.includes(i) ? x + m.steps : x));
    const { o, laps } = splitProgress(c2);
    const done = lapsFinished(c2);
    const passWin = !allPast(c) && allPast(c2);
    const used: [boolean, boolean] = passWin ? (me === 0 ? [false, sl.used[1]] : [sl.used[0], false]) : sl.used;
    const v = c2[g.lo];
    const opening = lapsOpening(c2) || lapsOpening(c);
    const gluedBelow = !opening && (g.lo === 0 ? v === ARRIVAL : g.lo - 1 !== sl.sleeper && mixGlued(c2[g.lo - 1], v));
    const gluedAbove = !opening && g.hi < n - 1 && g.hi + 1 !== sl.sleeper && mixGlued(c2[g.hi + 1], v);
    next = {
      o,
      current: done ? me : other,
      turn: state.turn + 1,
      over: done,
      winner: done ? me : -1,
      sleep: { ...sl, laps, sleeper: -1, left: 0, used, ...(passWin ? { won: me } : {}) },
      log: [...state.log, { player: me, move: { pos: g.lo, steps: m.steps }, gluedBelow, gluedAbove, ...(passWin ? { passWin: true } : {}) }],
    };
  }
  if (next.over) return next;
  // chi deve muovere non ha mosse: salta il turno (l'animale che dorme si sveglia) e muove di nuovo chi ha appena mosso
  if (!hasMoves(mixStOf(next))) {
    const last = next.log[next.log.length - 1];
    next = { ...next, current: me, turn: next.turn + 1, sleep: { ...next.sleep!, sleeper: -1, left: 0 }, log: [...next.log.slice(0, -1), { ...last, skipped: other }] };
  }
  return next;
}
