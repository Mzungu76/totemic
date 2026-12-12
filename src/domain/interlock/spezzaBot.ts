/**
 * Bot dei Tre giri con «Spezza e Sigilla» (senza effetti). Rappresentazione compatta: orientamenti, fase d'apertura e sigilli (maschera di giunti).
 * Le regole sono le stesse di `sleep.ts` (apertura a teste singole, gruppi incollati, stop al primo allineamento, Spezza dal mezzo di un gruppo o dal
 * Fuoco, sigillo sul giunto spezzato); un test controlla che le mosse coincidano. Il bot gioca il giro: senza effetti i giri sono indipendenti.
 *
 * Livelli: Facile 2 mezzi turni (e spesso a caso), Medio 3, Difficile 5, Maestro esatto fino a 5 teste (poche centinaia di migliaia di stati),
 * altrimenti approfondimento progressivo con tetto di tempo.
 */
import type { IMove, IState } from './model';

interface C {
  o: number[];
  op: boolean;
  seal: number;
  /** giunto appena spezzato dall'avversario (−1 nessuno): in questa mossa non si richiude */
  hot: number;
  /** false = gioco base (niente Spezza) */
  split: boolean;
  /** apertura «dal Fuoco» (partite senza Magie): solo teste ancora al Fuoco, al più 1 collegamento fra teste girate (2 a 6 teste) */
  fire?: boolean;
}
interface Mv {
  /** 0 rotazione (anche in apertura), 1 spezza */
  k: 0 | 1;
  pos: number;
  s: number;
}

const m6 = (x: number) => ((x % 6) + 6) % 6;
const allZero = (o: readonly number[]) => o.every((x) => x === 0);

/** Collegamenti fra teste già girate (orientamento ≠ 0) dopo aver girato la testa `p` di `s` scatti in apertura. */
function fireLinks(o: readonly number[], p: number, s: number): number {
  let links = 0;
  for (let q = 0; q + 1 < o.length; q++) {
    const a = q === p ? o[q] + s : o[q];
    const b = q + 1 === p ? o[q + 1] + s : o[q + 1];
    if (a !== 0 && a === b) links++;
  }
  return links;
}

function gen(c: C): Mv[] {
  const out: Mv[] = [];
  const o = c.o;
  const n = o.length;
  if (c.op) {
    for (let p = 0; p < n; p++) {
      if (c.fire && o[p] !== 0) continue;
      for (let s = 1; o[p] + s <= 5; s++) if (!c.fire || fireLinks(o, p, s) <= (n >= 6 ? 2 : 1)) out.push({ k: 0, pos: p, s });
    }
    return out;
  }
  let lo = 0;
  while (lo < n) {
    let hi = lo;
    while (hi + 1 < n && o[hi + 1] === o[lo]) hi++;
    const anchored = lo === 0 && o[0] === 0;
    const above = hi < n - 1 ? m6(o[hi + 1] - o[hi]) : 99;
    if (!anchored) {
      const below = m6((lo ? o[lo - 1] : 0) - o[lo]);
      const mx = Math.min(below, above, 5);
      for (let s = 1; s <= mx; s++) if (!((lo === c.hot && s === below) || (hi + 1 === c.hot && s === above))) out.push({ k: 0, pos: lo, s });
    }
    if (c.split) for (let i = anchored ? lo : lo + 1; i <= hi; i++) {
      if ((c.seal >> i) & 1) continue;
      const mx = hi + 1 === c.hot ? Math.min(above - 1, 5) : Math.min(above, 5);
      for (let s = 1; s <= mx; s++) out.push({ k: 1, pos: i, s });
    }
    lo = hi + 1;
  }
  return out;
}

/** Stato dopo la mossa; `win` = chi ha mosso ha fatto Makoka. */
function play(c: C, m: Mv): { c: C; win: boolean } {
  const o = c.o.slice();
  const n = o.length;
  if (c.op) {
    o[m.pos] += m.s;
    return { c: { o, op: o.some((x) => x === 0), seal: c.seal, hot: -1, split: c.split, fire: c.fire }, win: false };
  }
  let hi = m.pos;
  while (hi + 1 < n && c.o[hi + 1] === c.o[m.pos]) hi++;
  for (let j = m.pos; j <= hi; j++) o[j] = m6(o[j] + m.s);
  const seal = m.k === 1 ? c.seal | (1 << m.pos) : c.seal;
  return { c: { o, op: false, seal, hot: m.k === 1 ? m.pos : -1, split: c.split, fire: c.fire }, win: allZero(o) };
}

const keyOf = (c: C) => {
  let k = 0;
  for (let i = c.o.length - 1; i >= 0; i--) k = k * 6 + c.o[i];
  return (((((k * 2 + (c.op ? 1 : 0)) * 64 + c.seal) * 7 + (c.hot + 1)) * 8 + c.o.length) * 2 + (c.split ? 1 : 0)) * 2 + (c.fire ? 1 : 0);
};

// ───────── esatto (con memoria condivisa tra le mosse) ─────────
/** valore per chi muove: plies·2 + 1 se vince, plies·2 se perde (chi vince accorcia, chi perde allunga) */
const exact = new Map<number, number>();
function solve(c: C): number {
  const k = keyOf(c);
  const hit = exact.get(k);
  if (hit !== undefined) return hit;
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const m of gen(c)) {
    const r = play(c, m);
    if (r.win) {
      bestWin = 1;
      break;
    }
    const v = solve(r.c);
    const pl = (v >> 1) + 1;
    if (v & 1) worstLoss = Math.max(worstLoss, pl);
    else bestWin = Math.min(bestWin, pl);
  }
  const res = bestWin < Infinity ? bestWin * 2 + 1 : worstLoss * 2;
  exact.set(k, res);
  return res;
}

// ───────── ricerca limitata ─────────
const TIMEOUT = Symbol('timeout');
let deadline = Infinity;
let nodes = 0;
const tt = new Map<number, number>();
/** Valore esatto alla profondità d (senza potature, quindi la memoria è sempre valida): 1000+d vittoria, −(1000+d) sconfitta, 0 ignoto. */
function nega(c: C, d: number): number {
  if ((++nodes & 1023) === 0 && Date.now() > deadline) throw TIMEOUT;
  if (d === 0) return 0;
  const key = keyOf(c) * 64 + d;
  const hit = tt.get(key);
  if (hit !== undefined) return hit;
  let best = -10_000;
  for (const m of gen(c)) {
    const r = play(c, m);
    const v = r.win ? 1000 + d : -nega(r.c, d - 1);
    if (v > best) best = v;
    if (best > 1000) break; // vittoria immediata: non serve guardare oltre
  }
  if (best === -10_000) best = -1000; // senza mosse si perde (non succede con queste regole)
  tt.set(key, best);
  return best;
}

function fromState(state: IState): C {
  const op = !!state.sleep?.open && state.sleep.open.some((u) => u === 0);
  const seal = (state.sleep?.seals ?? []).reduce((m, j) => m | (1 << j), 0);
  return { o: [...state.o], op, seal, hot: state.sleep?.hot ?? -1, split: !!state.sleep?.spezza, ...(state.sleep?.fireOpen ? { fire: true } : {}) };
}
const toMove = (m: Mv): IMove => (m.k === 1 ? { pos: m.pos, steps: -3, to: m.s } : { pos: m.pos, steps: m.s });

/** Probabilità di giocare a caso (una svista) per livello: Facile, Medio, Difficile, Maestro. */
const SLIP = [0.35, 0.12, 0.05, 0.03] as const;
const DEPTH = [2, 3, 5, 0] as const;
const BUDGET_MS = [200, 400, 700, 1500] as const;

export function spezzaBotMove(state: IState, level: number, rand: () => number): IMove {
  const lv = Math.max(0, Math.min(3, level));
  const c = fromState(state);
  const ms = gen(c);
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  // la vittoria immediata non si sbaglia mai
  const now = ms.filter((m) => play(c, m).win);
  if (now.length) return toMove(pick(now));
  if (rand() < SLIP[lv]) return toMove(pick(ms));
  if (lv === 3 && (c.o.length <= 5 || !c.split)) {
    if (exact.size > 2_000_000) exact.clear();
    const vals = ms.map((m) => solve(play(c, m).c));
    const wins = ms.filter((_, i) => (vals[i] & 1) === 0);
    if (wins.length) {
      const fast = Math.min(...vals.filter((v) => (v & 1) === 0).map((v) => v >> 1));
      return toMove(pick(ms.filter((_, i) => (vals[i] & 1) === 0 && vals[i] >> 1 === fast)));
    }
    const slow = Math.max(...vals.map((v) => v >> 1));
    return toMove(pick(ms.filter((_, i) => vals[i] >> 1 === slow)));
  }
  // ricerca limitata: profondità fissa (Facile, Medio, Difficile) o approfondimento progressivo (Maestro a 6 teste), sempre con un tetto di tempo
  if (tt.size > 1_500_000) tt.clear();
  deadline = Date.now() + BUDGET_MS[lv];
  nodes = 0;
  let best: Mv[] = ms;
  const maxD = DEPTH[lv] || 40;
  try {
    for (let d = 1; d <= maxD; d++) {
      const sc = ms.map((m) => {
        const r = play(c, m);
        return r.win ? 2000 : -nega(r.c, d - 1);
      });
      const top = Math.max(...sc);
      best = ms.filter((_, i) => sc[i] === top);
      if (top >= 900) break; // vittoria forzata trovata
    }
  } catch (e) {
    if (e !== TIMEOUT) throw e;
  }
  deadline = Infinity;
  return toMove(pick(best));
}

/** Per i test: le mosse del modello compatto (stesso ordine di `sleepMoves` non garantito). */
export const spezzaCompactMoves = (state: IState): IMove[] => gen(fromState(state)).map(toMove);

/**
 * Giudizio su una mossa giocata (per «Rivedi»): 'win' = mantiene o conquista la vittoria, 'err' = c'era una vittoria e la mossa la perde, 'ok' altrimenti.
 * Esatto fino a 5 teste; a 6 teste con la ricerca limitata (`depth` mezzi turni, vittorie forzate entro l'orizzonte).
 */
export function spezzaVerdict(state: IState, played: IMove, depth = 6): 'win' | 'err' | 'ok' {
  const c = fromState(state);
  const ms = gen(c);
  const same = (m: Mv) => {
    const x = toMove(m);
    return x.pos === played.pos && x.steps === played.steps && (x.to ?? -1) === (played.to ?? -1);
  };
  const val = (m: Mv): number => {
    const r = play(c, m);
    if (r.win) return 1;
    if (c.o.length <= 5 || !c.split) return (solve(r.c) & 1) === 1 ? -1 : 1;
    deadline = Infinity;
    const v = -nega(r.c, depth - 1);
    return v >= 900 ? 1 : v <= -900 ? -1 : 0;
  };
  const vals = ms.map(val);
  const idx = ms.findIndex(same);
  if (idx < 0) return 'ok';
  const anyWin = vals.some((v) => v === 1);
  if (vals[idx] === 1) return 'win';
  return anyWin && (c.o.length <= 5 || !c.split || vals[idx] === -1) ? 'err' : 'ok';
}
