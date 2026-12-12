/**
 * Finali esatti a 6 teste per il bot senza Magie (12/12/2026): la tabella completa a 6 teste non sta in un telefono (537 milioni di
 * posizioni), quindi si tengono solo le posizioni con pochi collegamenti aperti (`ENDGAME_LINKS`), dove la ricerca del bot si ferma.
 * Stesso indice di `senzaTables.ts`, ristretto: vedi `endgameIndex`.
 */
import type { LabState } from '../../lab/engine';
import { permRank } from './senzaTables';

/** Collegamenti aperti (Fuoco compreso) fino a cui c'è il valore esatto. */
export const ENDGAME_LINKS = 3;

export const openLinks = (o: readonly number[]): number => {
  let c = o[0] !== 0 ? 1 : 0;
  for (let i = 0; i + 1 < o.length; i++) if (o[i] !== o[i + 1]) c++;
  return c;
};

type Lookup = (s: Pick<LabState, 'o' | 'perm' | 'bz'>) => boolean | null;
const lookups = new Map<string, Lookup>();
const keyOf = (n: number, libera: boolean): string => `${libera ? 'libera' : 'senza'}_n${n}`;

/** Registra una tabella dei finali (o, per le misure, una funzione che ne fa le veci). */
export const setEndgame = (n: number, libera: boolean, f: Lookup | null): void => void (f ? lookups.set(keyOf(n, libera), f) : lookups.delete(keyOf(n, libera)));

/** Valore esatto per chi muove, se la posizione è tra i finali registrati. */
export function endgameWins(s: Pick<LabState, 'o' | 'perm' | 'bz'>, libera: boolean): boolean | null {
  const f = lookups.get(keyOf(s.o.length, libera));
  return f ? f(s) : null;
}

/** Ordine dei totem con al più `ENDGAME_LINKS` collegamenti aperti, per altezza: posizione nella tabella ristretta. */
const totemRank = new Map<number, Int32Array>();
function ranks(n: number): Int32Array {
  let r = totemRank.get(n);
  if (!r) {
    r = new Int32Array(6 ** n).fill(-1);
    let k = 0;
    for (let c = 0; c < 6 ** n; c++) {
      const o: number[] = [];
      let x = c;
      for (let i = 0; i < n; i++) {
        o.push(x % 6);
        x = Math.floor(x / 6);
      }
      if (openLinks(o) <= ENDGAME_LINKS) r[c] = k++;
    }
    totemRank.set(n, r);
  }
  return r;
}
/** Quanti totem hanno al più `ENDGAME_LINKS` collegamenti aperti. */
export const endgameTotems = (n: number): number => ranks(n).reduce((m, v) => Math.max(m, v + 1), 0);

/** Indice nella tabella ristretta (−1 se la posizione ha troppi collegamenti aperti). */
export function endgameIndex(s: Pick<LabState, 'o' | 'perm' | 'bz'>): number {
  const n = s.o.length;
  let c = 0;
  for (let i = n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  const t = ranks(n)[c];
  if (t < 0) return -1;
  const land = (s.bz ?? 0) & ((1 << (n - 2)) - 1);
  return (permRank(s.perm) * (1 << (n - 2)) + land) * endgameTotems(n) + t;
}

/** Registra una tabella ristretta (bit per posizione, ordine di `endgameIndex`). */
export function setEndgameTable(n: number, libera: boolean, bits: Uint8Array): void {
  setEndgame(n, libera, (s) => {
    const i = endgameIndex(s);
    return i < 0 ? null : ((bits[i >> 3] >> (i & 7)) & 1) === 1;
  });
}
