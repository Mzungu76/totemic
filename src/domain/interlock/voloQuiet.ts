/**
 * Posizioni «quiete» del Volo (dal 09/12/2026): dopo l'apertura, prima che qualcuno usi una Magia o voli. Il loro valore esatto, per ogni
 * coppia di Magie e ogni Luna della Tre Lune, è in `voloQuietTables.ts`. In una posizione vinta una rotazione basta a tenere la vittoria
 * nel 96–98% dei casi (valutazione del 08/12/2026), e dopo una rotazione la posizione resta quieta: finché il gioco è quieto il bot trova
 * subito la rotazione giusta, anche a 6 teste, dove il calcolo esatto all'inizio della Luna non finisce in tempo.
 */
import type { LabMove, LabState } from '../../lab/engine';
import { payoff } from './voloExact';
import { apply, gen, kindOf, ROT, toLabMove, toSt, type St } from './voloFast';
import type { OpeningCtx } from './voloOpening';
import { QUIET_TABLES } from './voloQuietTables';

const decoded = new Map<number, Uint8Array>();
function table(n: number): Uint8Array | null {
  if (!QUIET_TABLES[n]) return null;
  if (!decoded.has(n)) {
    const bin = atob(QUIET_TABLES[n]);
    const t = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) t[i] = bin.charCodeAt(i);
    decoded.set(n, t);
  }
  return decoded.get(n)!;
}

/** La posizione (stato compatto) è quieta: uccelli in cima, nessuna Magia ricevuta, nessuno che dorme o è arrabbiato. */
export const isQuiet = (s: St): boolean => s.fx === 0 && s.sl < 0 && s.an < 0 && s.birds === ((1 << (s.n - 1)) | (1 << (s.n - 2)));

/** Chi muove nella posizione quieta `s` vince? null se non c'è tabella o la posizione non è quieta. */
export function quietWins(s: St, ctx: OpeningCtx['kind'], lead: boolean): boolean | null {
  const t = table(s.n);
  if (!t || !isQuiet(s) || s.tM > 3 || s.tO > 3) return null;
  const len = 6 ** s.n;
  let c = 0;
  for (let i = s.n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  const block = ctx === 'luna' ? s.tM * 4 + s.tO : ctx === 'first' ? 16 : 17 + (lead ? 16 : 0) + s.tM * 4 + s.tO;
  const i = block * len + c;
  return ((t[i >> 3] >> (i & 7)) & 1) === 1;
}

/** Una rotazione che tiene la vittoria da una posizione quieta (a caso tra quelle), null se non si sa o non c'è. */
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
  return wins.length ? toLabMove(wins[Math.floor(rand() * wins.length)]) : null;
}
