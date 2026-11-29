/**
 * Variante da torneo: nessun totem casuale e nessuna regola della torta. Il totem parte tutto allineato al Fuoco e i giocatori
 * lo disallineano a turno (APERTURA); quando tutte le teste hanno lasciato il Fuoco si gioca con le regole normali.
 * Le regole dell'apertura sono in `sleep.ts` (`inOpening`, `openingMoves`); qui ci sono la partenza e i bot.
 */
import { createGameFrom, isFinished, legalMoves, mustWin, turnGroup, type IMove, type IState } from './model';
import { OPEN_MAX, animalAt, botSleepMove, inOpening, sleepMoves, withSleep } from './sleep';
import { botV2Move } from './v2';

/** Partita da torneo: tutte le teste a 0, tutti gli effetti disponibili (anche in apertura, ma mai alla prima mossa), `starter` muove per primo. */
export function createTournamentGame(blocks: number, starter: 0 | 1, v2 = false): IState {
  const g = withSleep(createGameFrom(Array.from({ length: blocks }, () => 0), starter), false, true, true, v2);
  return { ...g, sleep: { ...g.sleep!, open: Array.from({ length: blocks }, () => 0) } };
}

// ───────────────────────────── Bot dell'apertura ─────────────────────────────
// Il bot vede l'apertura come un gioco a sé (giri delle teste, senza gli effetti) e valuta le posizioni con cui si passa al gioco normale
// con il solutore del gioco base: Facile gioca a caso, Medio e Difficile guardano 3 e 5 mezzi turni avanti, il Maestro risolve tutto.
// Gli effetti li tiene per il gioco normale (lì il suo calcolo è molto più forte): in apertura li usa solo il Facile, ogni tanto, e chi
// non ha altre mosse.

/** Facile a caso; Medio 5 mezzi turni (con le posizioni di passaggio valutate in modo approssimato); Difficile 9 mezzi turni con le posizioni di passaggio esatte; Maestro esatto. */
const DEPTH = [1, 5, 9, 99] as const;
const P7 = (i: number) => 7 ** i;

interface Tables {
  w1: Map<number, boolean>;
  l1: Map<number, boolean>;
  w1x: Map<number, boolean>;
  l1x: Map<number, boolean>;
  w2: Map<string, boolean>;
  l2: Map<string, boolean>;
  exact: Int8Array;
}
const tables = new Map<number, Tables>();
const tablesFor = (n: number): Tables => {
  let t = tables.get(n);
  if (!t) {
    t = { w1: new Map(), l1: new Map(), w1x: new Map(), l1x: new Map(), w2: new Map(), l2: new Map(), exact: new Int8Array(7 ** n) };
    tables.set(n, t);
  }
  return t;
};

/** Il bot ha visto la partita di apertura da qui: `k` = giri delle teste per posizione (cifre in base 7). */
function makeSearch(n: number) {
  const t = tablesFor(n);
  const uOf = (k: number, i: number) => Math.floor(k / P7(i)) % 7;
  const orient = (k: number) => Array.from({ length: n }, (_, i) => uOf(k, i) % 6);
  const allMoved = (k: number) => {
    for (let j = 0; j < n; j++) if (uOf(k, j) === 0) return false;
    return true;
  };
  const moves1 = (k: number): number[] => {
    const r: number[] = [];
    for (let i = 0; i < n; i++) {
      const u = uOf(k, i);
      for (let s = 1; s <= Math.min(5, OPEN_MAX - u); s++) r.push(k + s * P7(i));
    }
    return r;
  };
  // gioco normale a profondità limitata (senza effetti)
  const win2 = (o: number[], d: number): boolean => {
    if (isFinished(o) || d <= 0) return false;
    const key = o.join('') + d;
    const h = t.w2.get(key);
    if (h !== undefined) return h;
    let r = false;
    for (const m of legalMoves(o)) {
      const x = turnGroup(o, m);
      if (isFinished(x) || loss2(x, d - 1)) {
        r = true;
        break;
      }
    }
    t.w2.set(key, r);
    return r;
  };
  const loss2 = (o: number[], d: number): boolean => {
    if (isFinished(o)) return true;
    if (d <= 0) return false;
    const key = o.join('') + d;
    const h = t.l2.get(key);
    if (h !== undefined) return h;
    const mv = legalMoves(o);
    const r = mv.length > 0 && mv.every((m) => win2(turnGroup(o, m), d - 1));
    t.l2.set(key, r);
    return r;
  };
  const win1 = (k: number, d: number): boolean => {
    if (d <= 0) return false;
    const key = k * 8 + d;
    const h = t.w1.get(key);
    if (h !== undefined) return h;
    let r = false;
    for (const k2 of moves1(k)) {
      if (allMoved(k2) ? loss2(orient(k2), d - 1) : loss1(k2, d - 1)) {
        r = true;
        break;
      }
    }
    t.w1.set(key, r);
    return r;
  };
  const loss1 = (k: number, d: number): boolean => {
    if (d <= 0) return false;
    const key = k * 8 + d;
    const h = t.l1.get(key);
    if (h !== undefined) return h;
    const r = moves1(k).every((k2) => (allMoved(k2) ? win2(orient(k2), d - 1) : win1(k2, d - 1)));
    t.l1.set(key, r);
    return r;
  };
  // a profondità limitata ma con le posizioni di passaggio esatte (Difficile)
  const win1x = (k: number, d: number): boolean => {
    if (d <= 0) return false;
    const key = k * 16 + d;
    const h = t.w1x.get(key);
    if (h !== undefined) return h;
    let r = false;
    for (const k2 of moves1(k)) {
      if (allMoved(k2) ? !mustWin(orient(k2)) : loss1x(k2, d - 1)) {
        r = true;
        break;
      }
    }
    t.w1x.set(key, r);
    return r;
  };
  const loss1x = (k: number, d: number): boolean => {
    if (d <= 0) return false;
    const key = k * 16 + d;
    const h = t.l1x.get(key);
    if (h !== undefined) return h;
    const r = moves1(k).every((k2) => (allMoved(k2) ? mustWin(orient(k2)) : win1x(k2, d - 1)));
    t.l1x.set(key, r);
    return r;
  };
  // esatto (Maestro): chi muove vince?
  const winX = (k: number): boolean => {
    if (t.exact[k]) return t.exact[k] === 1;
    let w = false;
    for (const k2 of moves1(k)) {
      if (allMoved(k2) ? !mustWin(orient(k2)) : !winX(k2)) {
        w = true;
        break;
      }
    }
    t.exact[k] = w ? 1 : 2;
    return w;
  };
  return { allMoved, orient, win1, loss1, win1x, loss1x, win2, loss2, winX };
}

/** Mossa del bot in apertura (livelli 0–3). */
export function botOpeningMove(state: IState, level: number, rand: () => number): IMove {
  const all = sleepMoves(state);
  const rots = all.filter((m) => m.steps > 0);
  const effects = all.filter((m) => m.steps <= 0);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  if (!rots.length) return pick(all);
  const depth = DEPTH[Math.min(level, DEPTH.length - 1)];
  if (depth <= 1) return effects.length && rand() < 0.12 ? pick(effects) : pick(rots);
  const n = state.o.length;
  const S = makeSearch(n);
  const open = state.sleep!.open!;
  let k = 0;
  for (let p = 0; p < n; p++) k += open[animalAt(state, p)] * P7(p);
  const after = (m: IMove) => k + m.steps * P7(m.pos);
  if (depth >= 99) {
    const w = rots.filter((m) => (S.allMoved(after(m)) ? !mustWin(S.orient(after(m))) : !S.winX(after(m))));
    return pick(w.length ? w : rots);
  }
  const exact = depth >= 9; // Difficile: posizioni di passaggio esatte
  const winning = rots.filter((m) =>
    S.allMoved(after(m)) ? (exact ? !mustWin(S.orient(after(m))) : S.loss2(S.orient(after(m)), depth - 1)) : exact ? S.loss1x(after(m), depth - 1) : S.loss1(after(m), depth - 1),
  );
  if (winning.length) return pick(winning);
  const safe = rots.filter(
    (m) => !(S.allMoved(after(m)) ? (exact ? mustWin(S.orient(after(m))) : S.win2(S.orient(after(m)), depth - 1)) : exact ? S.win1x(after(m), depth - 1) : S.win1(after(m), depth - 1)),
  );
  return pick(safe.length ? safe : rots);
}

/** Mossa del bot in qualsiasi momento della partita (apertura della variante da torneo, oppure gioco normale con gli effetti). */
export function botAnyMove(state: IState, level: number, rand: () => number): IMove {
  if (inOpening(state)) return botOpeningMove(state, level, rand);
  return state.sleep?.v2 ? botV2Move(state, level, rand) : botSleepMove(state, level, rand);
}
