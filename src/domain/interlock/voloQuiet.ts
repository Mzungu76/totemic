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
import { QUIET_EXTRA_MOVES, QUIET_LUNA_TABLES } from './voloQuietExtra';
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
/**
 * Blocchi della tabella della Luna sola (o terza Luna) con uccelli volati o una figura fissata, nell'ordine di
 * `scripts/solver/quietExtra.cpp` (famiglia 0): per ogni maschera degli uccelli (2 bit) crescente, `fx` 0 o con un bit crescente (non uccelli
 * in cima con `fx` 0: è la tabella quieta), Magie 0–3 × 0–3.
 */
export function quietLunaBlocks(n: number): { birds: number; fx: number; tM: number; tO: number }[] {
  const out: { birds: number; fx: number; tM: number; tO: number }[] = [];
  const top = (1 << (n - 1)) | (1 << (n - 2));
  for (let bd = 0; bd < 1 << n; bd++) {
    if (popcount(bd) !== 2) continue;
    for (let fx = 0; fx < 1 << n; fx = fx ? fx << 1 : 1) {
      if (bd === top && fx === 0) continue;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) out.push({ birds: bd, fx, tM: a, tO: b });
    }
  }
  return out;
}
const lunaIndex = new Map<number, Map<number, number>>();
function lunaBlock(n: number, birds: number, fx: number, tM: number, tO: number): number {
  if (!lunaIndex.has(n)) lunaIndex.set(n, new Map(quietLunaBlocks(n).map((b, i) => [((b.birds * 64 + b.fx) * 4 + b.tM) * 4 + b.tO, i])));
  return lunaIndex.get(n)!.get(((birds * 64 + fx) * 4 + tM) * 4 + tO) ?? -1;
}
/**
 * Tabella della Luna sola compatta: un byte per blocco (0 tutte perse, 1 tutte vinte tranne c = 0, 2 miste), poi i bit dei soli blocchi
 * misti. Restituisce il valore o null.
 */
const lunaMixed = new Map<number, Int32Array>();
function lunaValue(n: number, block: number, c: number): boolean | null {
  const t = decode(QUIET_LUNA_TABLES, 'l', n);
  if (!t) return null;
  const blocks = quietLunaBlocks(n).length;
  if (!lunaMixed.has(n)) {
    const pos = new Int32Array(blocks);
    for (let i = 0, k = 0; i < blocks; i++) pos[i] = t[i] === 2 ? k++ : -1;
    lunaMixed.set(n, pos);
  }
  const kind = t[block];
  if (kind !== 2) return kind === 1 && c > 0;
  const i = lunaMixed.get(n)![block] * 6 ** n + c;
  return ((t[blocks + (i >> 3)] >> (i & 7)) & 1) === 1;
}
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
 * Chi muove nella posizione quieta `s` vince? Anche dopo una o due Magie o con gli uccelli già volati (prima Luna della Tre Lune, Luna
 * sola). null se non c'è tabella o la posizione non è quieta.
 */
export function quietWins(s: St, ctx: OpeningCtx['kind'], lead: boolean): boolean | null {
  return quietIndex(s, ctx, lead)?.win ?? null;
}

type Fam = 'main' | 'luna' | 'fx' | 'bird';
/** Dove sta la posizione nelle tabelle (famiglia, blocco, c) e il suo valore; null se non c'è. */
function quietIndex(s: St, ctx: OpeningCtx['kind'], lead: boolean): { fam: Fam; block: number; c: number; win: boolean } | null {
  if (s.sl >= 0 || s.an >= 0 || s.tM > 3 || s.tO > 3) return null;
  let c = 0;
  for (let i = s.n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  const bits = (t: Uint8Array | null, block: number) => {
    if (!t || block < 0) return null;
    const i = block * 6 ** s.n + c;
    return ((t[i >> 3] >> (i & 7)) & 1) === 1;
  };
  let fam: Fam, block: number, win: boolean | null;
  if (ctx === 'luna' && (s.fx !== 0 || !settled(s))) {
    // Luna sola o terza Luna: uccelli volati o una figura fissata
    fam = 'luna';
    block = popcount(s.fx) <= 1 ? lunaBlock(s.n, s.birds, s.fx, s.tM, s.tO) : -1;
    win = block < 0 ? null : lunaValue(s.n, block, c);
  } else if (!settled(s)) {
    // uccelli già volati: nella prima Luna della Tre Lune, con al più una Magia usata
    if (ctx !== 'first') return null;
    fam = 'bird';
    block = birdBlock(s.n, s.birds, s.fx, s.tM, s.tO);
    win = bits(decode(QUIET_BIRD_TABLES, 'b', s.n), block);
  } else if (s.fx === 0) {
    // la prima Luna della Tre Lune ha un solo blocco: quello con 3 Magie a testa
    if (ctx === 'first' && (s.tM !== 3 || s.tO !== 3)) return null;
    fam = 'main';
    block = ctx === 'luna' ? s.tM * 4 + s.tO : ctx === 'first' ? 16 : 17 + (lead ? 16 : 0) + s.tM * 4 + s.tO;
    win = bits(table(s.n), block);
  } else {
    if (ctx !== 'first') return null;
    fam = 'fx';
    block = fxBlock(s.n, s.fx, s.tM, s.tO);
    win = bits(decode(QUIET_FX_TABLES, 'f', s.n), block);
  }
  return win === null ? null : { fam, block, c, win };
}

/** Ricerca binaria di `key` in `count` voci Uint32 little-endian di `v` (dopo `key` = Math.floor(voce / div)); indice o -1. */
function bsearch(v: DataView, count: number, key: number, div: number): number {
  let lo = 0, hi = count - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const k = Math.floor(v.getUint32(mid * 4, true) / div);
    if (k === key) return mid;
    if (k < key) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

/**
 * La mossa vincente (una Magia o un volo) delle posizioni quiete vinte in cui nessuna rotazione vince; null se la posizione non c'è. Posizioni
 * quiete (`voloQuietMoves.ts`): voci (blocco · 6^n + c) · 512 + tipo · 64 + a · 8 + b in ordine crescente. Le altre famiglie
 * (`voloQuietExtra.ts`): N indici blocco · 6^n + c crescenti (Uint32), poi N mosse tipo · 64 + a · 8 + b (Uint16).
 */
export function specialMove(s: St, ctx: OpeningCtx['kind'], lead: boolean): number | null {
  const at = quietIndex(s, ctx, lead);
  if (!at?.win) return null;
  const key = at.block * 6 ** s.n + at.c;
  let e: number;
  if (at.fam === 'main') {
    const t = decode(QUIET_MOVES, 'm', s.n);
    if (!t) return null;
    const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
    const i = bsearch(v, t.byteLength / 4, key, 512);
    if (i < 0) return null;
    e = v.getUint32(i * 4, true) & 511;
  } else {
    const t = decode(QUIET_EXTRA_MOVES[at.fam], `x${at.fam}`, s.n);
    if (!t) return null;
    const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
    const count = t.byteLength / 6;
    const i = bsearch(v, count, key, 1);
    if (i < 0) return null;
    e = v.getUint16(count * 4 + i * 2, true);
  }
  return mv((e >> 6) & 7, (e >> 3) & 7, e & 7);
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
