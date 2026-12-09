/**
 * Gioco esatto del Volo dopo l'apertura (dall'08/12/2026): ricerca completa con memoria che si ferma alla prima mossa vincente, come il
 * solutore della valutazione del 08/12/2026 (`solver.hpp`, modo rapido), sul motore compatto `voloFast.ts` (stesse regole dell'app). Il
 * gioco finisce sempre (non ci sono posizioni che si ripetono), quindi «vince / perde» è esatto anche senza contare i mezzi turni.
 * Conosce la Tre Lune: chi vince una Luna con poche Magie può perdere l'incontro. Le tabelle V2 e V3 (uguali a 4, 5 e 6 teste) dicono chi
 * vince la seconda e la terza Luna col gioco perfetto, date le Magie con cui si comincia.
 * La ricerca ha un tempo massimo: se non finisce, il bot ragiona come prima. La memoria resta tra una mossa e l'altra (anche quella di una
 * ricerca interrotta: i valori sono esatti), quindi più la Luna va avanti, più il bot gioca esatto.
 */
import type { LabMove, LabState } from '../../lab/engine';
import { apply, FLY, gen, keyOf, kindOf, ROT, toLabMove, toSt, type St } from './voloFast';
import type { OpeningCtx } from './voloOpening';
import { payoff } from './voloPayoff';
import { quietWins } from './voloQuiet';

type Ctx = OpeningCtx['kind'];
export { payoff };

/**
 * Memoria di dimensione fissa (2^22 posti, 36 MB) a due posti per chiave: una posizione nuova va nel primo posto e quella che c'era scende
 * nel secondo (chi era nel secondo si perde). Non si svuota mai tutta: restano sempre le posizioni viste per ultime, cioè quelle della Luna
 * in corso. I valori sono esatti, quindi perderne qualcuno costa solo tempo.
 */
const BITS = 22;
const SIZE = 1 << BITS;
let keys: Float64Array | null = null;
let vals: Uint8Array | null = null;
let used = 0;
function hashOf(k: number): number {
  const lo = k >>> 0, hi = (k / 4294967296) >>> 0;
  return (Math.imul(lo ^ Math.imul(hi, 0x9e3779b1), 0x85ebca6b) >>> (32 - BITS)) & ~1;
}
function get(k: number): number {
  if (!keys) return 0;
  const i = hashOf(k);
  if (keys[i] === k + 1) return vals![i];
  if (keys[i + 1] === k + 1) return vals![i + 1];
  return 0;
}
function put(k: number, v: number): void {
  if (!keys) {
    keys = new Float64Array(SIZE);
    vals = new Uint8Array(SIZE);
  }
  const i = hashOf(k);
  if (keys[i] === k + 1) return;
  if (keys[i] === 0 || keys[i + 1] === 0) used++;
  if (keys[i] !== 0) {
    keys[i + 1] = keys[i];
    vals![i + 1] = vals![i];
  }
  keys[i] = k + 1;
  vals![i] = v;
}

const TIMEOUT = new Error('tempo');
const CTX = { luna: 0, first: 1, second: 2 } as const;
/** Mosse in ordine: prima le rotazioni, poi i voli, poi le Magie (come il solutore della valutazione). */
const rank = (m: number) => (kindOf(m) === ROT ? 0 : kindOf(m) === FLY ? 1 : 2);
const ordered = (s: St): number[] => gen(s).sort((a, b) => rank(a) - rank(b));

interface Search {
  ctx: Ctx;
  deadline: number;
  nodes: number;
}

function moveWins(S: Search, s: St, m: number, lead: boolean): boolean {
  const nx = apply(s, m);
  if (nx.res) return payoff(S.ctx, nx.res > 0, nx.kM, nx.kO, lead);
  return nx.again ? wins(S, nx.s, lead) : !wins(S, nx.s, !lead);
}

/** Chi muove vince (con gioco perfetto)? */
function wins(S: Search, s: St, lead: boolean): boolean {
  const key = (keyOf(s) * 3 + CTX[S.ctx]) * 2 + (S.ctx === 'second' && lead ? 1 : 0);
  const hit = get(key);
  if (hit) return hit === 2;
  // posizione quieta: il valore è nelle tabelle
  const q = quietWins(s, S.ctx, lead);
  if (q !== null) return q;
  if ((++S.nodes & 1023) === 0 && Date.now() > S.deadline) throw TIMEOUT;
  let w = false;
  for (const m of ordered(s))
    if (moveWins(S, s, m, lead)) {
      w = true;
      break;
    }
  put(key, w ? 2 : 1);
  return w;
}

/**
 * Mossa esatta entro `ms` millisecondi: `{ win: true, move }` con una mossa vincente, `{ win: false }` se la posizione è persa con gioco
 * perfetto, null se il tempo non basta. `lead`: chi muove è avanti 1-0 (seconda Luna della Tre Lune).
 */
export function exactMove(s: LabState, ctx: Ctx, lead: boolean, ms: number, rand: () => number): { win: true; move: LabMove } | { win: false } | null {
  if (s.opening || s.winner !== -1 || s.draw) return null;
  const st = toSt(s);
  const S: Search = { ctx, deadline: Date.now() + ms, nodes: 0 };
  const moves = ordered(st);
  // a caso tra le mosse dello stesso tipo, così le partite non sono sempre uguali
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    if (rank(moves[i]) === rank(moves[j])) [moves[i], moves[j]] = [moves[j], moves[i]];
  }
  // A turni con tempi che raddoppiano: una mossa che chiede molto calcolo (di solito una Magia che perde) non blocca le altre. Il tempo
  // speso non si perde: le posizioni risolte restano in memoria. Misura del 09/12/2026, 6 teste, una posizione vinta con una Magia:
  // provando le mosse una dopo l'altra il calcolo durava da 4 s a più di 60 s secondo l'ordine.
  const end = Date.now() + ms;
  let open = moves;
  for (let slice = 50; open.length; slice *= 2) {
    const left: number[] = [];
    for (const m of open) {
      const now = Date.now();
      if (now >= end) return null;
      S.deadline = Math.min(end, now + slice);
      try {
        if (moveWins(S, st, m, lead)) return { win: true, move: toLabMove(m) };
      } catch (e) {
        if (e !== TIMEOUT) throw e;
        left.push(m);
      }
    }
    open = left;
  }
  return { win: false };
}

/** Svuota la memoria (per le misure). */
export function clearExact(): void {
  keys?.fill(0);
  used = 0;
}
/** Per le misure: posizioni in memoria. */
export const exactMemoSize = (): number => used;
