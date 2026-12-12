/**
 * Tabelle esatte di una Luna senza Magie (12/12/2026) per i bot: a 4 e 5 teste, con le regole attuali («senza Magie») e con la «variante
 * libera» (Volo e Balzo anche da allineati). Calcolate col motore della valutazione
 * (`game-analysis/valutazione-2026-12-11/technical/engine/tabella_dump.cpp`), generate in `tables/` da `scripts/solver/makeSenzaTables.py`.
 *
 * Per ogni posizione dopo l'apertura un bit: chi muove vince la Luna con gioco perfetto (le Lune sono indipendenti senza Magie, e il valore
 * non dipende da chi muove). Indice = ((rango(perm) · 2^(n−2) + balzati) · 6^n + Σ o[i]·6^i), con il rango lessicografico dell'ordine degli
 * animali e la maschera degli animali di terra che hanno già balzato. 5 teste: 7,5 milioni di posizioni, 180–195 KB compressi; si caricano
 * solo quando servono (`loadSenzaTable`), poi `senzaTable` le dà subito.
 */
import type { LabState } from '../../lab/engine';

const cache = new Map<string, Uint8Array>();
const keyOf = (n: number, libera: boolean): string => `${libera ? 'libera' : 'senza'}_n${n}`;

/** Le altezze con la tabella. */
export const hasSenzaTable = (n: number): boolean => n === 4 || n === 5;

async function source(n: number, libera: boolean): Promise<string | null> {
  // percorsi scritti per esteso: il bundler crea un pezzo separato per ciascuna tabella
  if (n === 4) return (libera ? await import('./tables/libera_n4') : await import('./tables/senza_n4')).default;
  if (n === 5) return (libera ? await import('./tables/libera_n5') : await import('./tables/senza_n5')).default;
  return null;
}

async function gunzip(b64: string): Promise<Uint8Array> {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** I byte della tabella (senza tenerla in memoria qui; null se per quell'altezza non c'è). */
export async function readSenzaTable(n: number, libera: boolean): Promise<Uint8Array | null> {
  const b64 = await source(n, libera);
  return b64 ? gunzip(b64) : null;
}

/** Carica (una volta) la tabella di quell'altezza e variante; false se non c'è. */
export async function loadSenzaTable(n: number, libera: boolean): Promise<boolean> {
  const k = keyOf(n, libera);
  if (cache.has(k)) return true;
  const t = await readSenzaTable(n, libera);
  if (!t) return false;
  cache.set(k, t);
  return true;
}

/** La tabella già caricata, o null. */
export const senzaTable = (n: number, libera: boolean): Uint8Array | null => cache.get(keyOf(n, libera)) ?? null;

const FACT = [1, 1, 2, 6, 24, 120, 720];
/** Rango lessicografico di un ordine degli animali (0..n−1). */
export function permRank(perm: readonly number[]): number {
  const n = perm.length;
  let r = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (perm[j] < perm[i]) c++;
    r += c * FACT[n - 1 - i];
  }
  return r;
}

/** L'indice della posizione (fuori dall'apertura) nella tabella. */
export function senzaIndex(s: Pick<LabState, 'o' | 'perm' | 'bz'>): number {
  const n = s.o.length;
  let c = 0;
  for (let i = n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  const land = (s.bz ?? 0) & ((1 << (n - 2)) - 1);
  return (permRank(s.perm) * (1 << (n - 2)) + land) * 6 ** n + c;
}

/** Chi muove in `s` vince la Luna con gioco perfetto? */
export function senzaWins(t: Uint8Array, s: Pick<LabState, 'o' | 'perm' | 'bz'>): boolean {
  const i = senzaIndex(s);
  return ((t[i >> 3] >> (i & 7)) & 1) === 1;
}

/**
 * Prepara le tabelle che servono al bot per questa partita (senza Magie: tutta la Luna a 4–5 teste, i finali a 6). Da chiamare prima di
 * `voloBotMove`, che è sincrono; senza tabelle il bot cerca e basta. Errori di caricamento: si gioca senza.
 */
export async function ensureSenzaData(state: { o: readonly number[]; sleep?: { rounds?: unknown; balzo?: boolean; tok?: unknown; libera?: boolean } }): Promise<void> {
  const sl = state.sleep;
  if (!sl?.rounds || !sl.balzo || sl.tok) return;
  const n = state.o.length;
  const libera = !!sl.libera;
  try {
    if (hasSenzaTable(n)) await loadSenzaTable(n, libera);
    else if (n === 6) await (await import('./senzaEndgameLoad')).loadSenzaEndgame(6, libera);
  } catch {
    // senza tabelle il bot ragiona con la ricerca
  }
}
