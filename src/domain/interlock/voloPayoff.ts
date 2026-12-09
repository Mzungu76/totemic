/** Esito di una Luna per l'incontro (Tre Lune), condiviso dal gioco esatto e dalle tabelle delle posizioni quiete. */
import type { OpeningCtx } from './voloOpening';

/** Terza Luna (dopo la ricarica): chi la inizia, con `a` Magie contro `b`, vince. */
const V3 = (a: number, b: number): boolean => a >= b;
/** Seconda Luna: chi la inizia (ha perso la prima), con `a` Magie contro `b` di chi è avanti, vince l'incontro. */
const V2 = (a: number, b: number): boolean => (b === 0 && a >= 1) || (a === 3 && b === 1);
const cap3 = (k: number) => Math.min(3, k);

type Ctx = OpeningCtx['kind'];
/** Esito per chi ha mosso, dato chi vince la Luna e le Magie dopo la mossa (`lead`: chi ha mosso è avanti 1-0, nella seconda Luna). */
export function payoff(ctx: Ctx, moverWinsLuna: boolean, kM: number, kO: number, lead: boolean): boolean {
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

