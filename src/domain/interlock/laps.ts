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
 * Variante «Speed» (`speed` = true; misure: rapporto di analisi e scratchpad `speed.cpp`): come i Due giri, ma
 * - nessun limite di scatti per mossa (non più 1–5): un gruppo gira fin dove le regole lo fermano (così in una mossa una testa ferma
 *   davanti al Fuoco può fare tutto il secondo giro, 6 scatti);
 * - nel primo giro TUTTE le teste, sole o in blocco, si fermano davanti al Fuoco (avanzamento 6); lì non sono allineate tra loro (il
 *   blocco si scioglie, come nel Mix) e ognuna riparte da sola, subito, senza aspettare le altre.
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

/** Due teste vicine con lo stesso avanzamento sono allineate (in Speed non davanti al Fuoco, dove i blocchi si sciolgono). */
const lapsGlued = (a: number, b: number, speed: boolean): boolean => a === b && !(speed && a === LAP_STEPS);

/** Gruppi che si possono scegliere. In apertura ogni testa è un gruppo a sé. */
export function lapsGroups(c: readonly number[], speed = false): LapsGroup[] {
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
    while (hi + 1 < n && lapsGlued(c[hi + 1], v, speed)) hi++;
    const below = lo === 0 ? LAP_STEPS - (v % LAP_STEPS) : c[lo - 1] > v ? c[lo - 1] - v : Infinity;
    const above = hi < n - 1 && c[hi + 1] > v ? c[hi + 1] - v : Infinity;
    const anchored = v === ARRIVAL;
    // Speed: nessun limite di scatti, ma nel primo giro ogni testa si ferma davanti al Fuoco
    const limit = speed ? (v < LAP_STEPS ? LAP_STEPS - v : Infinity) : MAX_STEPS;
    const max = anchored ? 0 : Math.min(ARRIVAL - v, below, above, limit);
    out.push({ members: Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), lo, hi, below: anchored ? 0 : below, above, max, anchored });
    lo = hi + 1;
  }
  return out;
}

export const lapsGroupAt = (c: readonly number[], pos: number, speed = false): LapsGroup | null => lapsGroups(c, speed).find((g) => g.members.includes(pos)) ?? null;

/** Mosse legali (la prima mossa è libera). */
export function lapsMoves(c: readonly number[], speed = false): IMove[] {
  const out: IMove[] = [];
  for (const g of lapsGroups(c, speed)) for (let s = 1; s <= g.max; s++) out.push({ pos: g.lo, steps: s });
  return out;
}

/** Avanzamento dopo la rotazione del gruppo che contiene `pos` (senza controllare la legalità). */
export function lapsRotate(c: readonly number[], pos: number, steps: number, speed = false): number[] {
  const g = lapsGroupAt(c, pos, speed);
  if (!g) return [...c];
  return c.map((x, i) => (g.members.includes(i) ? x + steps : x));
}

/** Collegamenti da disegnare (collari): nessuno in apertura; la base è legata al Fuoco solo quando è arrivata. */
export function lapsLocks(c: readonly number[], speed = false): boolean[] {
  if (lapsOpening(c)) return c.map(() => false);
  return c.map((x, i) => (i === 0 ? x === ARRIVAL : lapsGlued(x, c[i - 1], speed)));
}

// ───────────────────────────── Solutore esatto ─────────────────────────────
// Stati: 13^n (al più 4.826.809 a 6 teste). Esito per chi muove + mezzi turni con gioco perfetto (chi vince chiude presto, chi perde resiste).

const BASE = ARRIVAL + 1;
const tables = new Map<number, { win: Int8Array; plies: Int16Array }>();
function tableFor(n: number, speed: boolean) {
  const key = n + (speed ? 100 : 0);
  let t = tables.get(key);
  if (!t) {
    const size = BASE ** n;
    t = { win: new Int8Array(size).fill(-1), plies: new Int16Array(size) };
    tables.set(key, t);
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
export function lapsSolve(c: readonly number[], speed = false): LapsValue {
  const t = tableFor(c.length, speed);
  const k = codeOf(c);
  if (t.win[k] >= 0) return { win: t.win[k] === 1, plies: t.plies[k] };
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const g of lapsGroups(c, speed)) {
    for (let s = 1; s <= g.max; s++) {
      const next = c.map((x, i) => (i >= g.lo && i <= g.hi ? x + s : x));
      if (lapsFinished(next)) {
        bestWin = 1;
        continue;
      }
      const v = lapsSolve(next, speed);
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
export function lapsMoveValue(c: readonly number[], m: IMove, speed = false): LapsValue {
  const next = lapsRotate(c, m.pos, m.steps, speed);
  if (lapsFinished(next)) return { win: true, plies: 1 };
  const v = lapsSolve(next, speed);
  return { win: !v.win, plies: v.plies + 1 };
}

export const clearLapsMemo = (): void => tables.clear();

// ───────────────────────────── Bot ─────────────────────────────

/**
 * Livelli dei bot (Facile, Medio, Difficile, Maestro): tutti usano il solutore esatto, ma a ogni mossa sbagliano con questa probabilità.
 * L'errore è «plausibile»: una mossa a caso tra quelle che non lasciano all'avversario il totem da completare subito.
 */
export const LAPS_BOT_ERRORS = [0.7, 0.35, 0.15, 0.04] as const;

/** Mossa del bot (livelli 0–3). Chiude sempre il totem se può; se la posizione è persa resiste il più a lungo possibile. */
export function lapsBotMove(c: readonly number[], level: number, rand: () => number, turn = 1, speed = false): IMove {
  const moves = lapsMoves(c, speed);
  const pick = <T,>(a: T[]): T => a[Math.floor(rand() * a.length)];
  const finishing = moves.filter((m) => lapsFinished(lapsRotate(c, m.pos, m.steps, speed)));
  if (finishing.length) return pick(finishing);
  const err = LAPS_BOT_ERRORS[Math.max(0, Math.min(level, 3))];
  if (!(level >= 3 && turn === 0) && rand() < err) {
    const gives = (m: IMove) => {
      const next = lapsRotate(c, m.pos, m.steps, speed);
      return lapsMoves(next, speed).some((r) => lapsFinished(lapsRotate(next, r.pos, r.steps, speed)));
    };
    const plausible = moves.filter((m) => !gives(m));
    return pick(plausible.length ? plausible : moves);
  }
  const vals = moves.map((m) => lapsMoveValue(c, m, speed));
  const win = moves.filter((_, i) => vals[i].win);
  if (win.length) return pick(win);
  const far = Math.max(...vals.map((v) => v.plies));
  return pick(moves.filter((_, i) => vals[i].plies === far));
}

/** Avanzamento dallo stato di una partita «Due giri». */
export const progressOfState = (s: Pick<IState, 'o' | 'sleep'>): number[] => progressOf(s.o, s.sleep?.laps ?? s.o.map(() => 0));
