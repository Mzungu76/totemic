/**
 * Gioco esatto del Volo dopo l'apertura (dall'08/12/2026): ricerca completa con memoria che si ferma alla prima mossa vincente, come il
 * solutore della valutazione del 08/12/2026 (`solver.hpp`, modo rapido), ma sulle regole dell'app (`labMoves` / `labApply`). Il gioco
 * finisce sempre (non ci sono posizioni che si ripetono), quindi «vince / perde» è esatto anche senza contare i mezzi turni.
 * Conosce la Tre Lune: chi vince una Luna con poche Magie può perdere l'incontro. Le tabelle V2 e V3 (uguali a 4, 5 e 6 teste) dicono chi
 * vince la seconda e la terza Luna col gioco perfetto, date le Magie con cui si comincia.
 * La ricerca ha un tempo massimo: se non finisce, il bot ragiona come prima.
 */
import { labApply, labMoves, type LabMove, type LabState } from '../../lab/engine';
import { codeOf, layoutOf, type Layout } from '../../lab/solver';
import type { OpeningCtx } from './voloOpening';
import { VOLO_RULES } from './voloBot';

/** Terza Luna (dopo la ricarica): chi la inizia, con `a` Magie contro `b`, vince. */
const V3 = (a: number, b: number): boolean => a >= b;
/** Seconda Luna: chi la inizia (ha perso la prima), con `a` Magie contro `b` di chi è avanti, vince l'incontro. */
const V2 = (a: number, b: number): boolean => (b === 0 && a >= 1) || (a === 3 && b === 1);
const cap3 = (k: number) => Math.min(3, k);

/** Esito per chi ha mosso, dato chi vince la Luna e le Magie dopo la mossa (`lead`: chi ha mosso è avanti 1-0, nella seconda Luna). */
function payoff(ctx: OpeningCtx['kind'], moverWinsLuna: boolean, kM: number, kO: number, lead: boolean): boolean {
  if (ctx === 'luna') return moverWinsLuna;
  if (ctx === 'second') {
    if (moverWinsLuna === lead) return lead; // vince la Luna chi è avanti: incontro finito
    // 1-1: la terza Luna la inizia chi era avanti (ha perso questa), tutti con una Magia in più
    const kL = lead ? kM : kO, kT = lead ? kO : kM;
    const leaderWins = V3(cap3(kL + 1), cap3(kT + 1));
    return lead ? leaderWins : !leaderWins;
  }
  // prima Luna: chi la vince va avanti; la seconda la inizia chi l'ha persa
  return moverWinsLuna ? !V2(kO, kM) : V2(kM, kO);
}

const TIMEOUT = new Error('tempo');
const memo = new Map<number, boolean>();
const lays = new Map<number, Layout>();
const MEMO_MAX = 1_500_000;
const CTX = { luna: 0, first: 1, second: 2 } as const;

/** Mosse in ordine: prima le rotazioni, poi i voli, poi le Magie (come il solutore della valutazione). */
const rank = (m: LabMove) => (m.k === 'turn' ? 0 : m.k === 'shift' ? 1 : 2);
const ordered = (s: LabState): LabMove[] => labMoves(VOLO_RULES, s).sort((a, b) => rank(a) - rank(b));

interface Search {
  ctx: OpeningCtx['kind'];
  deadline: number;
  nodes: number;
  lay: Layout;
}

/** Dopo la mossa `m` da `s`, chi l'ha fatta vince? */
function moveWins(S: Search, s: LabState, m: LabMove, lead: boolean): boolean {
  const t = labApply(VOLO_RULES, s, m);
  if (t.winner !== -1) {
    const me = s.cur, other = me === 0 ? 1 : 0;
    return payoff(S.ctx, t.winner === me, t.tok?.[me] ?? 0, t.tok?.[other] ?? 0, lead);
  }
  if (t.draw) return false;
  return t.cur === s.cur ? wins(S, t, lead) : !wins(S, t, !lead);
}

/** Chi muove vince (con gioco perfetto)? */
function wins(S: Search, s: LabState, lead: boolean): boolean {
  const key = (codeOf(s, S.lay) * 3 + CTX[S.ctx]) * 2 + (S.ctx === 'second' && lead ? 1 : 0);
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  if ((++S.nodes & 1023) === 0 && Date.now() > S.deadline) throw TIMEOUT;
  let w = false;
  for (const m of ordered(s)) if (moveWins(S, { ...s, ply: 0 }, m, lead)) { w = true; break; }
  if (memo.size > MEMO_MAX) memo.clear();
  memo.set(key, w);
  return w;
}

/**
 * Mossa esatta entro `ms` millisecondi: `{ win: true, move }` con una mossa vincente (a caso tra quelle provate per prime), `{ win: false }`
 * se la posizione è persa con gioco perfetto, null se il tempo non basta. `lead`: chi muove è avanti 1-0 (seconda Luna della Tre Lune).
 */
export function exactMove(s: LabState, ctx: OpeningCtx['kind'], lead: boolean, ms: number, rand: () => number): { win: true; move: LabMove } | { win: false } | null {
  if (s.opening || s.winner !== -1 || s.draw) return null;
  const n = s.o.length;
  if (!lays.has(n)) lays.set(n, layoutOf(VOLO_RULES, n));
  const S: Search = { ctx, deadline: Date.now() + ms, nodes: 0, lay: lays.get(n)! };
  const root = { ...s, ply: 0 };
  const moves = ordered(root);
  // a caso tra le mosse dello stesso tipo, così le partite non sono sempre uguali
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    if (rank(moves[i]) === rank(moves[j])) [moves[i], moves[j]] = [moves[j], moves[i]];
  }
  try {
    for (const m of moves) if (moveWins(S, root, m, lead)) return { win: true, move: m };
    return { win: false };
  } catch (e) {
    if (e === TIMEOUT) return null;
    throw e;
  }
}

/** Per le misure: svuota la memoria. */
export const clearExact = (): void => memo.clear();
/** Per le misure: posizioni in memoria. */
export const exactMemoSize = (): number => memo.size;
