/**
 * Posizioni «quiete» del Volo (dal 09/12/2026): dopo l'apertura, prima che qualcuno usi una Magia o voli. Il loro valore esatto, per ogni
 * coppia di Magie e ogni Luna della Tre Lune, è in `voloQuietTables.ts`. In una posizione vinta una rotazione basta a tenere la vittoria
 * nel 96–98% dei casi (valutazione del 08/12/2026), e dopo una rotazione la posizione resta quieta: finché il gioco è quieto il bot trova
 * subito la rotazione giusta, anche a 6 teste, dove il calcolo esatto all'inizio della Luna non finisce in tempo.
 */
import type { LabMove, LabState } from '../../lab/engine';
import { payoff } from './voloPayoff';
import { apply, gen, kindOf, mv, ROT, toLabMove, toSt, type St } from './voloFast';
import type { OpeningCtx } from './voloOpening';
import { QUIET_BIRD_TABLES } from './voloQuietBirdTables';
import { QUIET_FX_TABLES } from './voloQuietFxTables';
import { QUIET_MOVES } from './voloQuietMoves';
import { QUIET_TABLES } from './voloQuietTables';

const decoded = new Map<string, Uint8Array>();
function decode(src: Record<number, string>, name: string, n: number): Uint8Array | null {
  if (!src[n]) return null;
  const id = `${name}${n}`;
  if (!decoded.has(id)) {
    const bin = atob(src[n]);
    const t = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) t[i] = bin.charCodeAt(i);
    decoded.set(id, t);
  }
  return decoded.get(id)!;
}
const table = (n: number) => decode(QUIET_TABLES, 'q', n);

const popcount = (x: number) => {
  let c = 0;
  for (; x; x &= x - 1) c++;
  return c;
};
/**
 * Blocchi della tabella dopo una o due Magie (prima Luna della Tre Lune), nell'ordine di `scripts/solver/quietFxTable.cpp`: `fx` con un bit
 * crescente × Magie (3, 2), (2, 3); poi `fx` con due bit × (3, 1), (2, 2), (1, 3).
 */
export function quietFxBlocks(n: number): { fx: number; tM: number; tO: number }[] {
  const out: { fx: number; tM: number; tO: number }[] = [];
  for (let pc = 1; pc <= 2; pc++)
    for (let fx = 1; fx < 1 << n; fx++) {
      if (popcount(fx) !== pc) continue;
      for (let a = 3; a >= 0; a--) {
        const b = 6 - pc - a;
        if (b >= 0 && b <= 3) out.push({ fx, tM: a, tO: b });
      }
    }
  return out;
}
const fxIndex = new Map<number, Map<number, number>>();
/**
 * Blocchi della tabella con gli uccelli già volati (prima Luna della Tre Lune), nell'ordine di `scripts/solver/quietBirdTable.cpp`: per
 * ogni maschera degli uccelli (non in cima) crescente, `fx` 0 con Magie (3, 3), poi `fx` con un bit crescente × (3, 2), (2, 3).
 */
export function quietBirdBlocks(n: number): { birds: number; fx: number; tM: number; tO: number }[] {
  const out: { birds: number; fx: number; tM: number; tO: number }[] = [];
  const top = (1 << (n - 1)) | (1 << (n - 2));
  for (let bd = 0; bd < 1 << n; bd++) {
    if (popcount(bd) !== 2 || bd === top) continue;
    out.push({ birds: bd, fx: 0, tM: 3, tO: 3 });
    for (let fx = 1; fx < 1 << n; fx <<= 1) out.push({ birds: bd, fx, tM: 3, tO: 2 }, { birds: bd, fx, tM: 2, tO: 3 });
  }
  return out;
}
const birdIndex = new Map<number, Map<number, number>>();
function birdBlock(n: number, birds: number, fx: number, tM: number, tO: number): number {
  if (!birdIndex.has(n)) birdIndex.set(n, new Map(quietBirdBlocks(n).map((b, i) => [((b.birds * 64 + b.fx) * 4 + b.tM) * 4 + b.tO, i])));
  return birdIndex.get(n)!.get(((birds * 64 + fx) * 4 + tM) * 4 + tO) ?? -1;
}

function fxBlock(n: number, fx: number, tM: number, tO: number): number {
  if (!fxIndex.has(n)) fxIndex.set(n, new Map(quietFxBlocks(n).map((b, i) => [(b.fx * 4 + b.tM) * 4 + b.tO, i])));
  return fxIndex.get(n)!.get((fx * 4 + tM) * 4 + tO) ?? -1;
}

/** Uccelli in cima, nessuno che dorme o è arrabbiato (le Magie ricevute contano a parte). */
const settled = (s: St): boolean => s.sl < 0 && s.an < 0 && s.birds === ((1 << (s.n - 1)) | (1 << (s.n - 2)));
/** La posizione (stato compatto) è quieta: uccelli in cima, nessuna Magia ricevuta, nessuno che dorme o è arrabbiato. */
export const isQuiet = (s: St): boolean => s.fx === 0 && settled(s);

/**
 * Chi muove nella posizione quieta `s` vince? Anche dopo una o due Magie nella prima Luna della Tre Lune. null se non c'è tabella o la
 * posizione non è quieta.
 */
export function quietWins(s: St, ctx: OpeningCtx['kind'], lead: boolean): boolean | null {
  const at = quietIndex(s, ctx, lead);
  return at ? ((at.t[at.i >> 3] >> (at.i & 7)) & 1) === 1 : null;
}

/** Dove sta la posizione nelle tabelle (`fx`: tabella dopo una o due Magie); null se non c'è. */
function quietIndex(s: St, ctx: OpeningCtx['kind'], lead: boolean): { t: Uint8Array; i: number; fx: boolean } | null {
  if (s.sl >= 0 || s.an >= 0 || s.tM > 3 || s.tO > 3) return null;
  let t: Uint8Array | null, block: number;
  if (!settled(s)) {
    // uccelli già volati: solo nella prima Luna della Tre Lune, con al più una Magia usata
    if (ctx !== 'first') return null;
    t = decode(QUIET_BIRD_TABLES, 'b', s.n);
    block = t ? birdBlock(s.n, s.birds, s.fx, s.tM, s.tO) : -1;
  } else if (s.fx === 0) {
    // la prima Luna della Tre Lune ha un solo blocco: quello con 3 Magie a testa
    if (ctx === 'first' && (s.tM !== 3 || s.tO !== 3)) return null;
    t = table(s.n);
    block = ctx === 'luna' ? s.tM * 4 + s.tO : ctx === 'first' ? 16 : 17 + (lead ? 16 : 0) + s.tM * 4 + s.tO;
  } else {
    if (ctx !== 'first') return null;
    t = decode(QUIET_FX_TABLES, 'f', s.n);
    block = t ? fxBlock(s.n, s.fx, s.tM, s.tO) : -1;
  }
  if (!t || block < 0) return null;
  let c = 0;
  for (let i = s.n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  return { t, i: block * 6 ** s.n + c, fx: s.fx !== 0 || !settled(s) };
}

/**
 * La mossa vincente (una Magia o un volo) delle posizioni quiete vinte in cui nessuna rotazione vince, da `voloQuietMoves.ts`; null se la
 * posizione non c'è. Voci: indice nella tabella (blocco · 6^n + c) · 512 + tipo · 64 + a · 8 + b, in ordine crescente.
 */
function specialMove(s: St, ctx: OpeningCtx['kind'], lead: boolean): number | null {
  const at = quietIndex(s, ctx, lead);
  const t = decode(QUIET_MOVES, 'm', s.n);
  if (!at || at.fx || !t) return null;
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  let lo = 0, hi = t.byteLength / 4 - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const e = v.getUint32(mid * 4, true);
    const i = Math.floor(e / 512);
    if (i === at.i) return mv((e >> 6) & 7, (e >> 3) & 7, e & 7);
    if (i < at.i) lo = mid + 1;
    else hi = mid - 1;
  }
  return null;
}

/** Il valore della tabella per lo stato del laboratorio (null se non è nelle tabelle). */
export function quietValue(s: LabState, ctx: OpeningCtx['kind'], lead: boolean): boolean | null {
  return s.opening || s.winner !== -1 || s.draw ? null : quietWins(toSt(s), ctx, lead);
}

/**
 * Una mossa che tiene la vittoria da una posizione quieta: una rotazione (a caso tra quelle) o, se nessuna rotazione vince, la mossa della
 * tabella delle mosse; null se non si sa o la posizione è persa.
 */
export function quietMove(s: LabState, ctx: OpeningCtx['kind'], lead: boolean, rand: () => number): LabMove | null {
  if (s.opening || s.winner !== -1 || s.draw) return null;
  const st = toSt(s);
  if (quietWins(st, ctx, lead) === null) return null;
  const wins: number[] = [];
  for (const m of gen(st)) {
    if (kindOf(m) !== ROT) continue;
    const nx = apply(st, m);
    if (nx.res) {
      if (payoff(ctx, nx.res > 0, nx.kM, nx.kO, lead)) wins.push(m);
      continue;
    }
    const v = quietWins(nx.s, ctx, nx.again ? lead : !lead);
    if (v === null) continue;
    if (nx.again ? v : !v) wins.push(m);
  }
  if (wins.length) return toLabMove(wins[Math.floor(rand() * wins.length)]);
  // nessuna rotazione vince: se la posizione è vinta, la Magia o il volo che vince è nella tabella delle mosse
  const sp = specialMove(st, ctx, lead);
  return sp !== null && gen(st).includes(sp) ? toLabMove(sp) : null;
}
