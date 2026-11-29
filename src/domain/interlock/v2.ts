/**
 * «Versione torneo 2»: solutore compatto e bot per il gioco normale (Ordine). Rigioca le stesse regole di `applySleepMove` (verificate da `v2.test.ts`
 * su partite casuali): effetti contemporanei, Rabbia di gruppo e Paura che dà il controllo di una testa. Il Caos è gestito da `opening.ts`.
 */
import type { IMove, IState } from './model';

export interface V2S {
  o: number[];
  cur: 0 | 1;
  /** Maschere per giocatore (bit 0 = giocatore 0, bit 1 = giocatore 1): sonno, rabbia e paura già usati. */
  uZ: number;
  uR: number;
  uF: number;
  /** Animali che hanno già ricevuto un effetto (maschera di posizioni). */
  recv: number;
  /** Chi dorme (−1 nessuno); teste arrabbiate (maschera); testa impaurita da ciascun giocatore (−1 nessuna). */
  sl: number;
  am: number;
  fr0: number;
  fr1: number;
}
export interface V2Move {
  kind: 'rot' | 'zz' | 'rg' | 'fa' | 'fc';
  mv: IMove;
  ns?: V2S;
  winner?: 0 | 1;
}

const mod6 = (x: number) => ((x % 6) + 6) % 6;
const FIRE = -1;
const bit = (i: number) => 1 << i;

export function v2StateOf(state: Pick<IState, 'o' | 'current' | 'sleep'>): V2S {
  const sl = state.sleep!;
  const flags = (a: readonly boolean[] | undefined) => (a ? (a[0] ? 1 : 0) | (a[1] ? 2 : 0) : 0);
  const set = sl.angryAll ?? ((sl.angry ?? -1) >= 0 ? [sl.angry!] : []);
  return {
    o: [...state.o],
    cur: state.current,
    uZ: flags(sl.used),
    uR: flags(sl.rageUsed),
    uF: flags(sl.fearUsed),
    recv: sl.slept.reduce((m, p) => m | bit(p), 0),
    sl: sl.sleeper,
    am: set.reduce((m, p) => m | bit(p), 0),
    fr0: sl.frightened?.find((f) => f.owner === 0)?.pos ?? -1,
    fr1: sl.frightened?.find((f) => f.owner === 1)?.pos ?? -1,
  };
}

interface Grp {
  members: number[];
  first: number;
  anchored: boolean;
  max: number;
}

export function makeV2Solver(n: number) {
  const segs = (s: V2S): { seg: number[]; fromBase: boolean }[] => {
    const lower: number[] = [];
    const upper: number[] = [];
    for (let i = 0; i < n; i++) {
      if (i === s.sl) continue;
      (s.sl >= 0 && i > s.sl ? upper : lower).push(i);
    }
    const out: { seg: number[]; fromBase: boolean }[] = [];
    if (lower.length) out.push({ seg: lower, fromBase: true });
    if (upper.length) out.push({ seg: upper, fromBase: false });
    return out;
  };
  const groups = (o: number[], seg: number[], fromBase: boolean): Grp[] => {
    const gs: (Grp & { last: number })[] = [];
    for (let a = 0; a < seg.length; ) {
      let b = a;
      while (b + 1 < seg.length && o[seg[b + 1]] === o[seg[a]]) b++;
      gs.push({ members: seg.slice(a, b + 1), first: seg[a], last: seg[b], anchored: fromBase && a === 0 && o[seg[a]] === 0, max: 0 });
      a = b + 1;
    }
    gs.forEach((g, k) => {
      const below = k > 0 ? mod6(o[gs[k - 1].last] - o[g.first]) : fromBase ? mod6(0 - o[g.first]) : Infinity;
      const above = k < gs.length - 1 ? mod6(o[gs[k + 1].first] - o[g.last]) : Infinity;
      g.max = g.anchored ? 0 : Math.min(below, above, 5);
    });
    return gs;
  };
  const links = (s: V2S): [number, number][] => {
    const L: [number, number][] = [];
    for (const { seg, fromBase } of segs(s)) seg.forEach((b, k) => {
      const a = k > 0 ? seg[k - 1] : fromBase ? FIRE : null;
      if (a !== null) L.push([a, b]);
    });
    return L;
  };
  const closed = (o: number[], a: number, b: number) => (a === FIRE ? o[b] === 0 : o[a] === o[b]);
  const closesAny = (s: V2S, o2: number[]): boolean => {
    for (const [a, b] of links(s)) {
      const rel = (a >= 0 && (s.am >> a) & 1) || (s.am >> b) & 1;
      if (rel && !closed(s.o, a, b) && closed(o2, a, b)) return true;
    }
    return false;
  };
  const allZero = (o: number[]) => o.every((x) => x === 0);
  const neighbors = (s: V2S, i: number): { prev: number | null; next: number | null } => {
    for (const { seg, fromBase } of segs(s)) {
      const k = seg.indexOf(i);
      if (k >= 0) return { prev: k > 0 ? seg[k - 1] : fromBase ? FIRE : null, next: k < seg.length - 1 ? seg[k + 1] : null };
    }
    return { prev: null, next: null };
  };

  const expand = (s: V2S): V2Move[] => {
    const out: V2Move[] = [];
    const p = s.cur;
    const q = (1 - p) as 0 | 1;
    const base = (extra: Partial<V2S>): V2S => dropFear({ ...s, cur: q, sl: -1, am: 0, ...extra });
    for (const { seg, fromBase } of segs(s)) {
      for (const g of groups(s.o, seg, fromBase)) {
        let max = g.max;
        if (g.members.length === 1 && (s.fr0 === g.first || s.fr1 === g.first)) {
          if ((s.fr0 === g.first ? 0 : 1) !== p) continue; // la testa impaurita la muove solo chi l'ha impaurita
          max = Math.min(max, 1); // e solo di uno scatto
        }
        for (let st = 1; st <= max; st++) {
          const o2 = s.o.slice();
          for (const m of g.members) o2[m] = mod6(o2[m] + st);
          if (s.am && closesAny(s, o2)) continue;
          const mv = { pos: g.first, steps: st };
          if (allZero(o2)) out.push({ kind: 'rot', mv, winner: s.sl >= 0 ? q : p });
          else out.push({ kind: 'rot', mv, ns: base({ o: o2 }) });
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if ((s.recv >> i) & 1) continue;
      if (!((s.uZ >> p) & 1)) out.push({ kind: 'zz', mv: { pos: i, steps: 0 }, ns: base({ sl: i, uZ: s.uZ | (1 << p), recv: s.recv | bit(i) }) });
      if (!((s.uR >> p) & 1)) {
        const { prev, next } = neighbors(s, i);
        let members = [i];
        for (const { seg } of segs(s)) {
          const k = seg.indexOf(i);
          if (k < 0) continue;
          let lo = k;
          let hi = k;
          while (lo > 0 && s.o[seg[lo - 1]] === s.o[i]) lo--;
          while (hi < seg.length - 1 && s.o[seg[hi + 1]] === s.o[i]) hi++;
          members = seg.slice(lo, hi + 1);
        }
        let o2 = s.o;
        let am = 0;
        let ok = true;
        if (members.length > 1) for (const m of members) am |= bit(m);
        else {
          const v = mod6(s.o[i] + 1);
          if ((prev === FIRE && v === 0) || (prev !== null && prev >= 0 && s.o[prev] === v) || (next !== null && s.o[next] === v)) ok = false;
          else {
            const glued = (prev === FIRE && s.o[i] === 0) || (prev !== null && prev >= 0 && s.o[prev] === s.o[i]) || (next !== null && s.o[next] === s.o[i]);
            if (glued) {
              o2 = s.o.slice();
              o2[i] = v;
            }
            am = bit(i);
          }
        }
        if (ok) {
          let recv = s.recv;
          for (let k = 0; k < n; k++) if ((am >> k) & 1) recv |= bit(k);
          out.push({ kind: 'rg', mv: { pos: i, steps: -1 }, ns: base({ o: o2, am, uR: s.uR | (1 << p), recv }) });
        }
      }
      if (!((s.uF >> p) & 1)) {
        // Paura: la testa ruota subito di uno scatto (se così non si allinea) e passa sotto il controllo di chi la gioca
        const { prev, next } = neighbors(s, i);
        const v = mod6(s.o[i] + 1);
        if (!((prev === FIRE && v === 0) || (prev !== null && prev >= 0 && s.o[prev] === v) || (next !== null && s.o[next] === v))) {
          const o2 = s.o.slice();
          o2[i] = v;
          out.push({ kind: 'fa', mv: { pos: i, steps: -2 }, ns: base({ o: o2, uF: s.uF | (1 << p), recv: s.recv | bit(i), ...(p === 0 ? { fr0: i } : { fr1: i }) }) });
        }
      }
    }
    // toglie la Paura dell'avversario con la propria
    const theirs = q === 0 ? s.fr0 : s.fr1;
    if (theirs >= 0 && !((s.uF >> p) & 1)) out.push({ kind: 'fc', mv: { pos: theirs, steps: -3 }, ns: base({ uF: s.uF | (1 << p), ...(q === 0 ? { fr0: -1 } : { fr1: -1 }) }) });
    return out;
  };
  /** Una testa impaurita che si trova allineata smette di essere impaurita. */
  const dropFear = (st: V2S): V2S => {
    if (st.fr0 < 0 && st.fr1 < 0) return st;
    let { fr0, fr1 } = st;
    const aligned = (h: number) => {
      const { prev, next } = neighbors(st, h);
      return (prev === FIRE && st.o[h] === 0) || (prev !== null && prev >= 0 && st.o[prev] === st.o[h]) || (next !== null && st.o[next] === st.o[h]);
    };
    if (fr0 >= 0 && aligned(fr0)) fr0 = -1;
    if (fr1 >= 0 && aligned(fr1)) fr1 = -1;
    return fr0 === st.fr0 && fr1 === st.fr1 ? st : { ...st, fr0, fr1 };
  };

  /** Dopo una mossa di `mover`: se chi deve muovere non ha mosse perde (Rabbia) oppure salta il turno. */
  const settle = (ns: V2S, mover: 0 | 1): { over: true; winner: 0 | 1 } | { over: false; st: V2S } => {
    if (expand(ns).length > 0) return { over: false, st: ns };
    if (ns.am !== 0) return { over: true, winner: mover };
    const ps: V2S = dropFear({ ...ns, cur: mover, sl: -1, am: 0 });
    return expand(ps).length > 0 ? { over: false, st: ps } : { over: true, winner: mover };
  };
  const key = (s: V2S): number => {
    let c = 0;
    for (let i = n - 1; i >= 0; i--) c = c * 6 + s.o[i];
    c = c * 2 + s.cur;
    c = c * 4 + s.uZ;
    c = c * 4 + s.uR;
    c = c * 4 + s.uF;
    c = c * (1 << n) + s.recv;
    c = c * (n + 1) + (s.sl + 1);
    c = c * (1 << n) + s.am;
    c = c * (n + 1) + (s.fr0 + 1);
    return c * (n + 1) + (s.fr1 + 1);
  };

  // ── esatto ──
  const memo = new Map<number, number>();
  const solve = (s: V2S): { w: boolean; p: number } => {
    const k = key(s);
    const h = memo.get(k);
    if (h !== undefined) return { w: (h & 1) === 1, p: h >> 1 };
    let bestWin = Infinity;
    let worstLoss = 0;
    for (const m of expand(s)) {
      const r = evalMove(s, m);
      if (r.w) bestWin = Math.min(bestWin, r.p);
      else worstLoss = Math.max(worstLoss, r.p);
    }
    const res = bestWin < Infinity ? { w: true, p: bestWin } : { w: false, p: worstLoss };
    memo.set(k, res.p * 2 + (res.w ? 1 : 0));
    return res;
  };
  const evalMove = (s: V2S, m: V2Move): { w: boolean; p: number } => {
    if (m.winner !== undefined) return { w: m.winner === s.cur, p: 1 };
    const r = settle(m.ns!, s.cur);
    if (r.over) return { w: r.winner === s.cur, p: 1 };
    const sub = solve(r.st);
    return r.st.cur === s.cur ? { w: sub.w, p: sub.p + 2 } : { w: !sub.w, p: sub.p + 1 };
  };

  // ── a profondità limitata, con un tetto ai nodi visitati ──
  let nodes = 0;
  let budget = Infinity;
  class OutOfBudget extends Error {}
  const wMemo = new Map<number, boolean>();
  const lMemo = new Map<number, boolean>();
  const tick = () => {
    if (++nodes > budget) throw new OutOfBudget();
  };
  /** Chi muove forza la vittoria entro `d` mezzi turni? */
  const winIn = (s: V2S, d: number): boolean => {
    if (d <= 0) return false;
    const k = key(s) * 16 + d;
    const h = wMemo.get(k);
    if (h !== undefined) return h;
    tick();
    let r = false;
    for (const m of expand(s)) if (afterWins(s, m, d)) { r = true; break; }
    wMemo.set(k, r);
    return r;
  };
  /** Chi muove perde comunque entro `d` mezzi turni? */
  const loseIn = (s: V2S, d: number): boolean => {
    if (d <= 0) return false;
    const k = key(s) * 16 + d;
    const h = lMemo.get(k);
    if (h !== undefined) return h;
    tick();
    const mv = expand(s);
    let r = mv.length > 0;
    for (const m of mv) if (!afterLoses(s, m, d)) { r = false; break; }
    lMemo.set(k, r);
    return r;
  };
  /** Con la mossa `m` chi muove forza la vittoria entro `d` mezzi turni (la mossa compresa)? */
  const afterWins = (s: V2S, m: V2Move, d: number): boolean => {
    if (m.winner !== undefined) return m.winner === s.cur;
    const r = settle(m.ns!, s.cur);
    if (r.over) return r.winner === s.cur;
    return r.st.cur === s.cur ? winIn(r.st, d - 1) : loseIn(r.st, d - 1);
  };
  /** Con la mossa `m` chi muove perde comunque entro `d` mezzi turni? */
  const afterLoses = (s: V2S, m: V2Move, d: number): boolean => {
    if (m.winner !== undefined) return m.winner !== s.cur;
    const r = settle(m.ns!, s.cur);
    if (r.over) return r.winner !== s.cur;
    return r.st.cur === s.cur ? loseIn(r.st, d - 1) : winIn(r.st, d - 1);
  };
  /**
   * Quanto mette sotto pressione l'avversario la mossa `m`: la quota delle sue risposte dopo le quali chi muove forza la vittoria entro `d` mezzi turni
   * (1 = ogni risposta perde, 0 = nessuna). Serve a scegliere, fra le mosse che non perdono, quella che lo fa sbagliare più facilmente.
   */
  const pressure = (s: V2S, m: V2Move, d: number): number => {
    if (m.winner !== undefined) return m.winner === s.cur ? 1 : 0;
    const r = settle(m.ns!, s.cur);
    if (r.over) return r.winner === s.cur ? 1 : 0;
    if (r.st.cur === s.cur) return 0.5; // l'avversario salta il turno: nessuna informazione
    const replies = expand(r.st);
    let lose = 0;
    for (const rm of replies) if (afterLoses(r.st, rm, d - 1)) lose++;
    return lose / Math.max(1, replies.length);
  };
  /** Per una posizione persa: la quota delle risposte dell'avversario che NON gli fanno vincere entro `d` mezzi turni (più è alta, più deve cercare). */
  const hope = (s: V2S, m: V2Move, d: number): number => {
    if (m.winner !== undefined) return m.winner === s.cur ? 1 : 0;
    const r = settle(m.ns!, s.cur);
    if (r.over) return r.winner === s.cur ? 1 : 0;
    if (r.st.cur === s.cur) return 0.5;
    const replies = expand(r.st);
    let ok = 0;
    for (const rm of replies) if (!afterWins(r.st, rm, d - 1)) ok++;
    return ok / Math.max(1, replies.length);
  };
  const withBudget = <T,>(b: number, f: () => T): T | null => {
    nodes = 0;
    budget = b;
    try {
      return f();
    } catch (e) {
      if (e instanceof OutOfBudget) return null;
      throw e;
    } finally {
      budget = Infinity;
    }
  };
  /** Tiene la memoria entro un limite: le tabelle della ricerca crescono a ogni mossa e quelle vecchie servono poco. */
  const trim = () => {
    if (wMemo.size + lMemo.size > 3_000_000) {
      wMemo.clear();
      lMemo.clear();
    }
    if (memo.size > 4_000_000) memo.clear();
  };
  return { trim, expand, settle, solve, evalMove, afterWins, afterLoses, winIn, loseIn, pressure, hope, withBudget, clear: () => { memo.clear(); wMemo.clear(); lMemo.clear(); } };
}

// ───────────────────────────── Bot ─────────────────────────────

const solvers = new Map<number, ReturnType<typeof makeV2Solver>>();
const solverFor = (n: number) => {
  let s = solvers.get(n);
  if (!s) {
    s = makeV2Solver(n);
    solvers.set(n, s);
  }
  return s;
};
/**
 * Profondità (mezzi turni) e tetto di nodi per livello: Medio 5, Difficile 9, Maestro 13 (esatto a 4 teste, se la memoria regge). Il tetto limita il tempo di
 * pensiero (a 6 teste il Maestro impiega in media circa mezzo secondo); i livelli alti, senza una vittoria forzata, scelgono la mossa che lascia all'avversario
 * meno risposte sicure.
 */
const LEVELS = [
  { depth: 1, budget: 0 },
  { depth: 5, budget: 100_000 },
  { depth: 9, budget: 500_000 },
  { depth: 13, budget: 1_500_000 },
] as const;

/** Esito della ricerca del bot: le mosse tra cui sceglie, fino a che profondità ha visto e se la soluzione è esatta. */
export interface V2Search {
  moves: V2Move[];
  pool: V2Move[];
  /** Mezzi turni visti (0 = nessuna ricerca; 99 = esatto). */
  depth: number;
  /** C'è una vittoria forzata fra le mosse del gruppo? */
  winning: boolean;
}

/** Ricerca del bot (livelli 0–3) nel gioco normale della versione torneo 2. */
export function searchV2(state: IState, level: number, rand: () => number, over?: { depth?: number; budget?: number }): V2Search {
  const n = state.o.length;
  const sv = solverFor(n);
  sv.trim();
  const s = v2StateOf(state);
  const moves = sv.expand(s);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const finishing = moves.filter((m) => m.winner === s.cur);
  if (finishing.length) return { moves, pool: finishing, depth: 1, winning: true };
  const L = { ...LEVELS[Math.min(level, 3)], ...(over ?? {}) };
  const nonLosing = moves.filter((m) => !(m.winner !== undefined && m.winner !== s.cur));
  if (L.depth <= 1) {
    const rots = moves.filter((m) => m.kind === 'rot');
    const fx = moves.filter((m) => m.kind !== 'rot');
    const one = fx.length && (rand() < 0.15 || !rots.length) ? [pick(fx)] : rots.length ? rots : moves;
    return { moves, pool: one, depth: 0, winning: false };
  }
  if (level >= 3 && n <= 4) {
    // esatto: se la memoria non basta si ricade nella ricerca a profondità
    try {
      const ev = moves.map((m) => ({ m, r: sv.evalMove(s, m) }));
      const w = ev.filter((x) => x.r.w);
      if (w.length) return { moves, pool: w.map((x) => x.m), depth: 99, winning: true };
      const best = Math.max(...ev.map((x) => x.r.p));
      return { moves, pool: ev.filter((x) => x.r.p === best).map((x) => x.m), depth: 99, winning: false };
    } catch {
      sv.clear();
    }
  }
  // approfondimento iterativo (3, 5, 7, 9 mezzi turni) entro il tetto di nodi: si tiene l'ultimo risultato completo
  let win: V2Move[] = [];
  let safe: V2Move[] | null = null;
  let depth = 0;
  for (let d = 3; d <= L.depth; d += 2) {
    const res = sv.withBudget(L.budget, () => {
      const w = moves.filter((m) => sv.afterWins(s, m, d));
      return w.length ? { w, safe: null } : { w, safe: moves.filter((m) => !sv.afterLoses(s, m, d)) };
    });
    if (res === null) break;
    depth = d;
    if (res.w.length) {
      win = res.w; // c'è una vittoria forzata: si gioca quella
      break;
    }
    safe = res.safe;
    if (!safe || !safe.length) break; // nessuna mossa si salva: inutile guardare più lontano
  }
  let pool = win.length ? win : safe && safe.length ? safe : nonLosing;
  // senza una vittoria forzata, i livelli alti scelgono la mossa che lascia all'avversario meno risposte sicure (o, se la posizione è persa, più risposte che non vincono)
  if (level >= 2 && !win.length && depth >= 3 && pool.length > 1) {
    const score = sv.withBudget(L.budget, () => {
      const sc = pool.map((m) => (safe && safe.length ? sv.pressure(s, m, depth) : sv.hope(s, m, depth)));
      const best = Math.max(...sc);
      return pool.filter((_, i) => sc[i] >= best - 1e-9);
    });
    if (score) pool = score;
  }
  return { moves, pool: pool.length ? pool : moves, depth, winning: win.length > 0 };
}

/** Mossa del bot (livelli 0–3) nel gioco normale della versione torneo 2. */
export function botV2Move(state: IState, level: number, rand: () => number): IMove {
  let r: V2Search;
  try {
    r = searchV2(state, level, rand);
  } catch {
    // memoria esaurita o altro imprevisto: si svuotano le tabelle e si ripete con una ricerca più corta
    solverFor(state.o.length).clear();
    r = searchV2(state, Math.min(level, 1), rand);
  }
  return r.pool[Math.floor(rand() * r.pool.length)].mv;
}
