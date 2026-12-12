/** Caricamento dei finali esatti a 6 teste (`senzaEndgame.ts`), in un pezzo a parte: si scarica solo per le partite che li usano. */
import { setEndgameTable } from './senzaEndgame';

const done = new Set<string>();

async function gunzip(b64: string): Promise<Uint8Array> {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Carica (una volta) i finali di quell'altezza e variante; false se non ci sono. */
export async function loadSenzaEndgame(n: number, libera: boolean): Promise<boolean> {
  const k = `${libera ? 'l' : 's'}${n}`;
  if (done.has(k)) return true;
  if (n !== 6) return false;
  const b64 = (libera ? await import('./tables/libera_n6_finali') : await import('./tables/senza_n6_finali')).default;
  if (!b64) return false;
  setEndgameTable(n, libera, await gunzip(b64));
  done.add(k);
  return true;
}
