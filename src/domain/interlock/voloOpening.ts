/**
 * Apertura del Volo giocata col calcolo esatto (dall'08/12/2026). L'apertura finisce quando tutte le teste hanno lasciato il Fuoco; chi la
 * chiude lascia all'avversario un totem vinto in circa 7 casi su 8 (a Magie pari). Il valore esatto di ogni totem di chiusura è in
 * `voloOpeningTables.ts`, per la Luna e, nella Tre Lune, per l'incontro (le Magie spese in una Luna pesano sulle altre: a 4 teste nella prima
 * Luna 78 totem su 625 cambiano esito). Da lì il valore di ogni posizione dell'apertura si calcola a ritroso (al più 6^n stati, pochi
 * millisecondi). Si cerca prima di vincere l'incontro e, a parità, la Luna (vedi `setOpeningOrder`). Nella valutazione del 08/12/2026 il 75% degli errori decisivi del
 * Maestro era in apertura.
 */
import type { IMove, IState } from './model';
import { CLOSING_TABLES } from './voloOpeningTables';

const decoded = new Map<number, Uint8Array>();
function table(n: number): Uint8Array | null {
  if (!CLOSING_TABLES[n]) return null;
  if (!decoded.has(n)) {
    const bin = atob(CLOSING_TABLES[n]);
    const t = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) t[i] = bin.charCodeAt(i);
    decoded.set(n, t);
  }
  return decoded.get(n)!;
}

/** Quale incontro si gioca: `luna` = conta solo la Luna (Scintilla o terza Luna); `first` = prima Luna della Tre Lune; `second` = seconda. */
export type OpeningCtx = { kind: 'luna' } | { kind: 'first' } | { kind: 'second' };

/**
 * Cosa conta prima nella Tre Lune: l'incontro (come gioca l'app) o la Luna (solo per il laboratorio). Duello a 4 teste, Maestro contro
 * Maestro a 0,5 s, posti alternati: chi guarda prima l'incontro vince 28 incontri su 40 (`scripts/lab/openingDuel.ts`).
 */
let order: 'luna' | 'match' = 'match';
export const setOpeningOrder = (o: 'luna' | 'match'): void => {
  order = o;
  memo.clear();
};

const cap = (k: number) => Math.max(0, Math.min(3, k));
const bit = (t: Uint8Array, block: number, len: number, c: number) => {
  const i = block * len + c;
  return (t[i >> 3] >> (i & 7)) & 1;
};
/**
 * Valore di un totem di chiusura per chi muove dopo la chiusura (con `tM` Magie, chi l'ha chiusa `tO`): 2·(vince la cosa che conta
 * prima) + (vince l'altra), da 0 a 3 (dove conta solo la Luna: 0 o 3). `meLeads`: nella seconda Luna, chi muove dopo la chiusura è in vantaggio. null se la tabella non c'è.
 */
export function closingValue(n: number, tM: number, tO: number, open: readonly number[], ctx: OpeningCtx = { kind: 'luna' }, meLeads = false): number | null {
  const t = table(n);
  if (!t) return null;
  const len = 5 ** n;
  let c = 0;
  for (let i = n - 1; i >= 0; i--) c = c * 5 + (open[i] - 1);
  const luna = bit(t, cap(tM) * 4 + cap(tO), len, c);
  const hasMatch = t.length * 8 >= 49 * len;
  if (ctx.kind === 'luna' || !hasMatch) return 3 * luna;
  const block = ctx.kind === 'first' ? 16 : 17 + (meLeads ? 16 : 0) + cap(tM) * 4 + cap(tO);
  const match = bit(t, block, len, c);
  return order === 'luna' ? 2 * luna + match : 2 * match + luna;
}
/** Solo la Luna: chi muove dopo la chiusura la vince? */
export const closingWins = (n: number, tM: number, tO: number, open: readonly number[]): boolean | null => {
  const v = closingValue(n, tM, tO, open);
  return v === null ? null : v >= 2;
};

const memo = new Map<string, Uint8Array>();
const code = (open: readonly number[]) => open.reduce((c, v, i) => c + v * 6 ** i, 0);
const openingMoves = (open: readonly number[]): IMove[] => open.flatMap((u, pos) => Array.from({ length: 5 - u }, (_, s) => ({ pos, steps: s + 1 })));
const after = (open: readonly number[], m: IMove) => open.map((u, i) => (i === m.pos ? u + m.steps : u));

/**
 * Valore (0–3, come `closingValue`) per chi muove nell'apertura, con `a` Magie (l'altro `b`); `meLeads` come sopra, per chi muove adesso.
 * null se la tabella non c'è.
 */
export function openingValue(open: readonly number[], a: number, b: number, ctx: OpeningCtx = { kind: 'luna' }, meLeads = false): number | null {
  const n = open.length;
  if (!table(n)) return null;
  if (open.every((v) => v > 0)) return closingValue(n, a, b, open, ctx, meLeads)!; // già chiusa: chi muove è chi muove dopo la chiusura
  const key = `${n}.${cap(a)}.${cap(b)}.${ctx.kind}.${meLeads ? 1 : 0}`;
  if (!memo.has(key)) memo.set(key, new Uint8Array(6 ** n));
  const m = memo.get(key)!;
  const k = code(open);
  if (m[k]) return m[k] - 1;
  let best = -1;
  for (const mv of openingMoves(open)) {
    best = Math.max(best, moveValue(open, a, b, mv, ctx, meLeads));
    if (best === 3) break;
  }
  m[k] = best + 1;
  return best;
}
/** Valore per chi muove dopo la sua mossa `m`. */
function moveValue(open: readonly number[], a: number, b: number, m: IMove, ctx: OpeningCtx, meLeads: boolean): number {
  const o2 = after(open, m);
  return o2.every((v) => v > 0) ? 3 - closingValue(open.length, b, a, o2, ctx, !meLeads)! : 3 - openingValue(o2, b, a, ctx, !meLeads)!;
}
/** Solo la Luna: chi muove la vince con gioco perfetto? */
export const openingWins = (open: readonly number[], a: number, b: number): boolean | null => {
  const v = openingValue(open, a, b);
  return v === null ? null : v === 3;
};

/**
 * Mossa d'apertura esatta: una a caso tra le migliori (prima l'incontro, poi la Luna). Se è tutto perso, quella che lascia
 * all'avversario meno risposte migliori (più facile che sbagli), e a parità non chiude l'apertura. null se per quest'altezza non c'è tabella.
 */
export function exactOpeningMove(open: readonly number[], a: number, b: number, rand: () => number, ctx: OpeningCtx = { kind: 'luna' }, meLeads = false): IMove | null {
  const v0 = openingValue(open, a, b, ctx, meLeads);
  if (v0 === null) return null;
  const moves = openingMoves(open);
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
  const best = moves.filter((m) => moveValue(open, a, b, m, ctx, meLeads) === v0);
  if (v0 > 0) return pick(best);
  const score = (m: IMove): number => {
    const o2 = after(open, m);
    if (o2.every((v) => v > 0)) return 1000; // chiudere quando si perde: l'avversario ha già il totem in mano
    const v = openingValue(o2, b, a, ctx, !meLeads)!;
    const replies = openingMoves(o2);
    return replies.filter((r) => moveValue(o2, b, a, r, ctx, !meLeads) === v).length / replies.length;
  };
  const s = best.map(score);
  const min = Math.min(...s);
  return pick(best.filter((_, i) => s[i] === min));
}

/** Il contesto dell'incontro nello stato dell'app (Tre Lune a 2 punti: prima, seconda o terza Luna; altrimenti conta solo la Luna). */
export function openingCtx(state: IState): { ctx: OpeningCtx; meLeads: boolean } {
  const r = state.sleep?.rounds;
  if (!r || (r.target ?? 2) !== 2) return { ctx: { kind: 'luna' }, meLeads: false };
  const [p0, p1] = r.pts;
  // le tabelle della Tre Lune valgono per l'incontro con 3 Magie a testa all'inizio della prima Luna (`tokG`: non quelle che restano, che
  // calano appena qualcuno usa una Magia: fino al 09/12/2026 da lì il bot giocava solo per vincere la Luna e spendeva tutte le Magie)
  if (p0 + p1 === 0) return { ctx: { kind: (state.sleep!.tokG ?? state.sleep!.tok)?.every((k) => k === 3) ? 'first' : 'luna' }, meLeads: false };
  if (p0 + p1 === 1) { const leader = p0 > p1 ? 0 : 1; return { ctx: { kind: 'second' }, meLeads: state.current === leader }; }
  return { ctx: { kind: 'luna' }, meLeads: false };
}

/** Per l'app: la mossa d'apertura esatta nello stato del Volo (null se non si applica). */
export function voloOpeningMove(state: IState, rand: () => number): IMove | null {
  const sl = state.sleep;
  // le tabelle sono del Volo, con al più 3 Magie a testa
  if (!sl?.open || !sl.tok || !sl.volo || sl.tok.some((k) => k > 3)) return null;
  const me = state.current;
  const { ctx, meLeads } = openingCtx(state);
  return exactOpeningMove(sl.open, sl.tok[me], sl.tok[me === 0 ? 1 : 0], rand, ctx, meLeads);
}
