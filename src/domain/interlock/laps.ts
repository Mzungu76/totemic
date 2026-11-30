/**
 * Variante «Due giri» (classico senza effetti, totem che parte allineato). Analisi e misure: rapporto di analisi, sezione 19.
 *
 * - Ogni testa deve fare DUE giri. Avanzamento c = 6·giri + orientamento, da 0 (partenza, sul Fuoco) a 12 (arrivo).
 * - Partenza: tutte le teste sul Fuoco (c = 0). APERTURA: finché almeno una testa è ancora sul Fuoco, ogni mossa gira UNA testa
 *   qualsiasi, da sola, di 1..(5 − c) scatti: nessuna testa può superare il Fuoco in apertura e non ci sono allineamenti.
 * - Poi si gioca come nel classico: teste vicine con lo stesso avanzamento (stesso orientamento E stesso giro) sono allineate e girano
 *   insieme; una rotazione (1..5 scatti, in senso orario) si ferma al primo allineamento con un vicino CHE STA DAVANTI, la base si ferma
 *   davanti al Fuoco a ogni fine giro (6 e 12) e a 6 può ripartire; ogni testa si ferma all'arrivo (12).
 * - Vince chi porta tutte le teste a 12 (chi allinea l'ultima). La prima mossa è libera (1–5 scatti).
 *
 * Nello stato (`IState`) l'orientamento resta in `o` (0..5) e i giri completati sono in `sleep.laps` (0, 1 oppure 2 = arrivata), così
 * schermata, animazioni e registro funzionano come per le altre partite.
 */
import type { IMove, IState } from './model';

export const LAP_STEPS = 6;
export const ARRIVAL = 12;
/** Scatti massimi per mossa (come nel classico). */
const MAX_STEPS = 5;

/** Avanzamento di ogni testa (0..12). */
export const progressOf = (o: readonly number[], laps: readonly number[]): number[] => o.map((v, i) => LAP_STEPS * laps[i] + v);
/** Orientamento e giri da un avanzamento. */
export const splitProgress = (c: readonly number[]): { o: number[]; laps: number[] } => ({ o: c.map((x) => x % LAP_STEPS), laps: c.map((x) => Math.floor(x / LAP_STEPS)) });

/** Apertura in corso: almeno una testa è ancora sul Fuoco senza essersi mai mossa. */
export const lapsOpening = (c: readonly number[]): boolean => c.some((x) => x === 0);
export const lapsFinished = (c: readonly number[]): boolean => c.every((x) => x === ARRIVAL);

export interface LapsGroup {
  members: number[];
  lo: number;
  hi: number;
  /** Scatti per allinearsi a ciò che sta sotto (il vicino davanti, o il Fuoco per la base); Infinity se non c'è nulla da raggiungere. */
  below: number;
  /** Scatti per allinearsi al vicino sopra se sta davanti; Infinity altrimenti. */
  above: number;
  max: number;
  /** Arrivato (c = 12): non si muove più. */
  anchored: boolean;
}

/** Gruppi che si possono scegliere. In apertura ogni testa è un gruppo a sé. */
export function lapsGroups(c: readonly number[]): LapsGroup[] {
  const n = c.length;
  const out: LapsGroup[] = [];
  if (lapsOpening(c)) {
    for (let i = 0; i < n; i++) {
      const max = Math.max(0, MAX_STEPS - c[i]);
      out.push({ members: [i], lo: i, hi: i, below: Infinity, above: Infinity, max, anchored: false });
    }
    return out;
  }
  for (let lo = 0; lo < n; ) {
    const v = c[lo];
    let hi = lo;
    while (hi + 1 < n && c[hi + 1] === v) hi++;
    const below = lo === 0 ? LAP_STEPS - (v % LAP_STEPS) : c[lo - 1] > v ? c[lo - 1] - v : Infinity;
    const above = hi < n - 1 && c[hi + 1] > v ? c[hi + 1] - v : Infinity;
    const anchored = v === ARRIVAL;
    const max = anchored ? 0 : Math.min(ARRIVAL - v, below, above, MAX_STEPS);
    out.push({ members: Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), lo, hi, below: anchored ? 0 : below, above, max, anchored });
    lo = hi + 1;
  }
  return out;
}

export const lapsGroupAt = (c: readonly number[], pos: number): LapsGroup | null => lapsGroups(c).find((g) => g.members.includes(pos)) ?? null;

/** Mosse legali (la prima mossa è libera). */
export function lapsMoves(c: readonly number[]): IMove[] {
  const out: IMove[] = [];
  for (const g of lapsGroups(c)) for (let s = 1; s <= g.max; s++) out.push({ pos: g.lo, steps: s });
  return out;
}

/** Avanzamento dopo la rotazione del gruppo che contiene `pos` (senza controllare la legalità). */
export function lapsRotate(c: readonly number[], pos: number, steps: number): number[] {
  const g = lapsGroupAt(c, pos);
  if (!g) return [...c];
  return c.map((x, i) => (g.members.includes(i) ? x + steps : x));
}

/** Collegamenti da disegnare (collari): nessuno in apertura; la base è legata al Fuoco solo quando è arrivata. */
export function lapsLocks(c: readonly number[]): boolean[] {
  if (lapsOpening(c)) return c.map(() => false);
  return c.map((x, i) => (i === 0 ? x === ARRIVAL : x === c[i - 1]));
}

// ───────────────────────────── Solutore esatto ─────────────────────────────
// Stati: 13^n (al più 4.826.809 a 6 teste). Esito per chi muove + mezzi turni con gioco perfetto (chi vince chiude presto, chi perde resiste).

const BASE = ARRIVAL + 1;
const tables = new Map<number, { win: Int8Array; plies: Int16Array }>();
function tableFor(n: number) {
  let t = tables.get(n);
  if (!t) {
    const size = BASE ** n;
    t = { win: new Int8Array(size).fill(-1), plies: new Int16Array(size) };
    tables.set(n, t);
  }
  return t;
}
const codeOf = (c: readonly number[]): number => {
  let k = 0;
  for (let i = c.length - 1; i >= 0; i--) k = k * BASE + c[i];
  return k;
};

export interface LapsValue {
  /** Chi deve muovere vince con gioco perfetto. */
  win: boolean;
  plies: number;
}

/** Valore esatto per chi deve muovere da `c` (partita non finita). */
export function lapsSolve(c: readonly number[]): LapsValue {
  const t = tableFor(c.length);
  const k = codeOf(c);
  if (t.win[k] >= 0) return { win: t.win[k] === 1, plies: t.plies[k] };
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const g of lapsGroups(c)) {
    for (let s = 1; s <= g.max; s++) {
      const next = c.map((x, i) => (i >= g.lo && i <= g.hi ? x + s : x));
      if (lapsFinished(next)) {
        bestWin = 1;
        continue;
      }
      const v = lapsSolve(next);
      if (!v.win) bestWin = Math.min(bestWin, v.plies + 1);
      else worstLoss = Math.max(worstLoss, v.plies + 1);
    }
  }
  const r: LapsValue = bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
  t.win[k] = r.win ? 1 : 0;
  t.plies[k] = r.plies;
  return r;
}

/** Esito, per chi l'ha giocata, di una mossa da `c`. */
export function lapsMoveValue(c: readonly number[], m: IMove): LapsValue {
  const next = lapsRotate(c, m.pos, m.steps);
  if (lapsFinished(next)) return { win: true, plies: 1 };
  const v = lapsSolve(next);
  return { win: !v.win, plies: v.plies + 1 };
}

export const clearLapsMemo = (): void => tables.clear();

// ───────────────────────────── Bot ─────────────────────────────

/** Chi muove forza la vittoria entro `d` mezzi turni? */
function forced(c: readonly number[], d: number): boolean {
  if (d <= 0) return false;
  for (const m of lapsMoves(c)) {
    const next = lapsRotate(c, m.pos, m.steps);
    if (lapsFinished(next) || forcedLoss(next, d - 1)) return true;
  }
  return false;
}
function forcedLoss(c: readonly number[], d: number): boolean {
  if (d <= 0) return false;
  const ms = lapsMoves(c);
  return ms.length > 0 && ms.every((m) => {
    const next = lapsRotate(c, m.pos, m.steps);
    return !lapsFinished(next) && forced(next, d - 1);
  });
}

/** Profondità di ricerca dei livelli Facile, Medio, Difficile (il Maestro usa il solutore esatto). */
const DEPTH = [1, 3, 5] as const;
/** Il Maestro sbaglia ogni tanto (come nel gioco con gli effetti): in quel caso gioca la mossa del Difficile. */
export const LAPS_MAESTRO_SLIP = 0.04;

export function lapsBotMove(c: readonly number[], level: number, rand: () => number, turn = 1): IMove {
  const moves = lapsMoves(c);
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  const finishing = moves.filter((m) => lapsFinished(lapsRotate(c, m.pos, m.steps)));
  if (finishing.length) return pick(finishing);
  if (level >= 3 && !(turn > 0 && rand() < LAPS_MAESTRO_SLIP)) {
    const vals = moves.map((m) => lapsMoveValue(c, m));
    const win = moves.filter((_, i) => vals[i].win);
    if (win.length) return pick(win);
    const far = Math.max(...vals.map((v) => v.plies));
    return pick(moves.filter((_, i) => vals[i].plies === far));
  }
  const d = DEPTH[Math.min(level, 2)];
  if (d <= 1) return pick(moves);
  const winning = moves.filter((m) => forcedLoss(lapsRotate(c, m.pos, m.steps), d - 1));
  if (winning.length) return pick(winning);
  const safe = moves.filter((m) => !forced(lapsRotate(c, m.pos, m.steps), d - 1));
  return pick(safe.length ? safe : moves);
}

/** Avanzamento dallo stato di una partita «Due giri». */
export const progressOfState = (s: Pick<IState, 'o' | 'sleep'>): number[] => progressOf(s.o, s.sleep?.laps ?? s.o.map(() => 0));
