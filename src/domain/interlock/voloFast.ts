/**
 * Motore compatto del Volo dopo l'apertura, per il gioco esatto dei bot (dall'08/12/2026). Stesse regole di `labMoves` / `labApply` con
 * `VOLO_RULES` (verificato mossa per mossa in `src/domain/test/voloFast.test.ts`), scritto come il motore indipendente della valutazione
 * del 08/12/2026 (`technical/engine/makoka.hpp`): posizioni dal basso, stato dal punto di vista di chi muove, mosse come numeri.
 * È molte volte più veloce del motore del laboratorio, quindi il gioco esatto finisce più spesso nel tempo di una mossa.
 */

export interface St {
  n: number;
  /** Orientamenti per posizione (0 = base), 0..5. */
  o: number[];
  /** Posizioni degli uccelli (maschera). */
  birds: number;
  /** Posizioni che hanno già ricevuto una Magia in questa Luna (maschera). */
  fx: number;
  /** Testa che dorme / arrabbiata durante la mossa di chi muove (−1 = nessuna). */
  sl: number;
  an: number;
  /** Magie di chi muove / dell'avversario. */
  tM: number;
  tO: number;
}

/** Tipi di mossa: ROT a = testa più bassa del gruppo, b = scatti; SLP / RAG a = testa; FLY a = da, b = a. */
export const ROT = 0, SLP = 2, RAG = 3, FLY = 4;
export const mv = (k: number, a: number, b: number): number => (k << 8) | (a << 4) | b;
export const kindOf = (m: number): number => m >> 8;
export const aOf = (m: number): number => (m >> 4) & 15;
export const bOf = (m: number): number => m & 15;

const mod6 = (x: number) => ((x % 6) + 6) % 6;
const allZero = (o: number[], n: number) => {
  for (let i = 0; i < n; i++) if (o[i]) return false;
  return true;
};
const linkClosed = (o: number[], l: number) => (l === 0 ? o[0] === 0 : o[l] === o[l - 1]);
/** Allineata con un vicino o (la base) con il Fuoco, senza tener conto di chi dorme. */
const alignedAt = (o: number[], n: number, i: number) => (i > 0 && o[i - 1] === o[i]) || (i < n - 1 && o[i + 1] === o[i]) || (i === 0 && o[0] === 0);
const detachAligns = (o: number[], n: number, i: number) => {
  const v = mod6(o[i] + 1);
  return (i > 0 && o[i - 1] === v) || (i < n - 1 && o[i + 1] === v) || (i === 0 && v === 0);
};
const closesAngry = (o: number[], r: number[], n: number, an: number) => {
  for (let l = an; l <= an + 1; l++) if (l < n && !linkClosed(o, l) && linkClosed(r, l)) return true;
  return false;
};
/** ids[k] = posizione di prima della testa che finisce in k, quando la testa `from` vola in `to`. */
function shiftIds(n: number, from: number, to: number): number[] {
  const t: number[] = [];
  for (let k = 0; k < n; k++) if (k !== from) t.push(k);
  const ids: number[] = [];
  let d = 0;
  for (let k = 0; k < n; k++) ids.push(k === to ? from : t[d++]);
  return ids;
}
function shiftClosesAngry(o: number[], o2: number[], ids: number[], n: number, an: number): boolean {
  const b = ids.indexOf(an);
  for (let l = b; l <= b + 1; l++) {
    if (l >= n || !linkClosed(o2, l)) continue;
    const before = l === 0 ? ids[0] === 0 && o[0] === 0 : Math.abs(ids[l] - ids[l - 1]) === 1 && linkClosed(o, Math.max(ids[l], ids[l - 1]));
    if (!before) return true;
  }
  return false;
}

/** Mosse legali (rotazioni, poi Magie, poi voli). */
export function gen(s: St): number[] {
  const out: number[] = [];
  const { n, o } = s;
  const scan = (a: number, b: number, fromBase: boolean) => {
    for (let lo = a; lo < b; ) {
      const v = o[lo];
      let hi = lo;
      while (hi + 1 < b && o[hi + 1] === v) hi++;
      if (!(fromBase && lo === 0 && v === 0)) {
        const below = lo === a && !fromBase ? 99 : mod6((lo === 0 ? 0 : o[lo - 1]) - v);
        const above = hi < b - 1 ? mod6(o[hi + 1] - v) : 99;
        const mx = Math.min(below, above, 5);
        for (let st = 1; st <= mx; st++) {
          if (s.an >= 0) {
            const r = o.slice();
            for (let j = lo; j <= hi; j++) r[j] = mod6(r[j] + st);
            if (closesAngry(o, r, n, s.an)) continue;
          }
          out.push(mv(ROT, lo, st));
        }
      }
      lo = hi + 1;
    }
  };
  if (s.sl >= 0) {
    if (s.sl > 0) scan(0, s.sl, true);
    if (s.sl < n - 1) scan(s.sl + 1, n, false);
  } else scan(0, n, true);
  if (s.sl < 0 && s.an < 0 && s.tM > 0) {
    for (let i = 0; i < n; i++) if (!((s.fx >> i) & 1)) out.push(mv(SLP, i, 0));
    for (let i = 0; i < n; i++) if (!((s.fx >> i) & 1) && !detachAligns(o, n, i)) out.push(mv(RAG, i, 0));
  }
  for (let i = 0; i < n; i++) {
    if (!((s.birds >> i) & 1) || i === s.sl || alignedAt(o, n, i)) continue;
    for (let j = 0; j < i; j++) {
      if ((s.birds >> j) & 1) continue;
      const ids = shiftIds(n, i, j);
      const o2 = ids.map((k) => o[k]);
      if (o2.every((v, k) => v === o[k])) continue;
      if (s.an >= 0 && shiftClosesAngry(o, o2, ids, n, s.an)) continue;
      out.push(mv(FLY, i, j));
    }
  }
  return out;
}

const hasMoves = (s: St) => gen(s).length > 0;

/**
 * Esito di una mossa. res: 0 la Luna continua; +1 chi ha mosso vince la Luna; −1 la perde (vittoria al risveglio). again: l'avversario non
 * aveva mosse e ha saltato il turno, quindi `s` è di nuovo dal punto di vista di chi ha mosso. kM / kO: Magie di chi ha mosso e dell'altro.
 */
export interface Next {
  s: St;
  res: number;
  again: boolean;
  kM: number;
  kO: number;
}

export function apply(s: St, m: number): Next {
  const n = s.n;
  const t: St = { ...s, o: s.o.slice() };
  const k = kindOf(m), a = aOf(m), b = bOf(m);
  let spent = 0;
  if (k === ROT) {
    const v = s.o[a];
    const lim = s.sl >= 0 && a < s.sl ? s.sl : n;
    let hi = a;
    while (hi + 1 < lim && s.o[hi + 1] === v) hi++;
    for (let j = a; j <= hi; j++) t.o[j] = mod6(t.o[j] + b);
    if (allZero(t.o, n)) return { s: t, res: s.sl >= 0 ? -1 : 1, again: false, kM: s.tM, kO: s.tO };
    t.sl = -1;
    t.an = -1;
  } else if (k === SLP) {
    t.sl = a;
    t.an = -1;
    t.fx |= 1 << a;
    spent = 1;
  } else if (k === RAG) {
    if (alignedAt(s.o, n, a)) t.o[a] = mod6(t.o[a] + 1);
    t.an = a;
    t.sl = -1;
    t.fx |= 1 << a;
    spent = 1;
  } else {
    const ids = shiftIds(n, a, b);
    let fx2 = 0, bd2 = 0;
    for (let q = 0; q < n; q++) {
      t.o[q] = s.o[ids[q]];
      if ((s.fx >> ids[q]) & 1) fx2 |= 1 << q;
      if ((s.birds >> ids[q]) & 1) bd2 |= 1 << q;
    }
    t.fx = fx2;
    t.birds = bd2;
    t.sl = -1;
    t.an = -1;
  }
  const tm = s.tM - spent;
  t.tM = s.tO;
  t.tO = tm;
  if (hasMoves(t)) return { s: t, res: 0, again: false, kM: tm, kO: s.tO };
  if (t.an >= 0) return { s: t, res: 1, again: false, kM: tm, kO: s.tO }; // Rabbia: l'avversario resta senza mosse e perde
  const u: St = { ...t, sl: -1, an: -1, tM: t.tO, tO: t.tM };
  if (!hasMoves(u)) return { s: u, res: 1, again: false, kM: tm, kO: s.tO };
  return { s: u, res: 0, again: true, kM: tm, kO: s.tO };
}

/** Chiave numerica (n ≤ 6, < 2^40). Senza Magie in mano a nessuno le Magie già ricevute non contano più. */
export function keyOf(s: St): number {
  let c = 0;
  for (let i = s.n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  const fx = s.tM | s.tO ? s.fx : 0;
  return ((((((c * 64 + s.birds) * 64 + fx) * 8 + (s.sl + 1)) * 8 + (s.an + 1)) * 4 + s.tM) * 4 + s.tO) * 8 + s.n;
}

/** Dallo stato del laboratorio (fuori dall'apertura) a quello compatto. */
export function toSt(s: { o: readonly number[]; perm: readonly number[]; cur: 0 | 1; tok?: [number, number]; fx?: number; zz?: number; aa?: number }): St {
  const n = s.o.length;
  let birds = 0;
  for (let p = 0; p < n; p++) if (s.perm[p] >= n - 2) birds |= 1 << p;
  const at = (mask = 0) => (mask ? 31 - Math.clz32(mask) : -1);
  const other = s.cur === 0 ? 1 : 0;
  return { n, o: [...s.o], birds, fx: s.fx ?? 0, sl: at(s.zz), an: at(s.aa), tM: s.tok?.[s.cur] ?? 0, tO: s.tok?.[other] ?? 0 };
}
/** La mossa compatta come mossa del laboratorio. */
export function toLabMove(m: number): { k: 'turn'; pos: number; steps: number } | { k: 'shift'; from: number; to: number } | { k: 'sleep'; pos: number } | { k: 'rage'; pos: number } {
  const k = kindOf(m), a = aOf(m), b = bOf(m);
  if (k === ROT) return { k: 'turn', pos: a, steps: b };
  if (k === SLP) return { k: 'sleep', pos: a };
  if (k === RAG) return { k: 'rage', pos: a };
  return { k: 'shift', from: a, to: b };
}
