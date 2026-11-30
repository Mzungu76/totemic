/**
 * Come genStarts.ts, ma con Sonno, Rabbia e Inseguimento (il gioco): per ogni altezza e ogni totem valido, chi inizia vince con gioco perfetto (prima mossa di
 * un solo scatto) e se la partita è «già decisa» in pochi mezzi turni. Serve a scegliere partenze equilibrate senza calcolare nulla al volo.
 * Si rigenera con: NODE_OPTIONS=--max-old-space-size=8000 npx tsx scripts/genStartsSleep.ts  (un test ne controlla un campione).
 */
import { writeFileSync } from 'node:fs';
import { isValidStart } from '../src/domain/interlock/model';
import { clearSleepMemo, sleepMemoSize, sleepStartResult } from '../src/domain/interlock/sleep';

const quickPlies = (blocks: number): number => Math.floor(1.5 * blocks);
const toB64 = (bits: Uint8Array) => Buffer.from(bits).toString('base64');
const out: string[] = [];
for (const n of (process.env.GEN_HEIGHTS ?? '4,5').split(',').map(Number)) { // con la Rabbia il solutore esatto regge fino a 4 teste (a 5 supera il limite delle mappe): oltre si usa una partenza casuale e la regola della torta
  const size = 6 ** n;
  const first = new Uint8Array(Math.ceil(size / 8));
  const quick = new Uint8Array(Math.ceil(size / 8));
  let valid = 0, firstWins = 0, quickN = 0;
  for (let code = 0; code < size; code++) {
    const o: number[] = [];
    let c = code;
    for (let i = 0; i < n; i++) {
      o.push(c % 6);
      c = Math.floor(c / 6);
    }
    if (!isValidStart(o)) continue;
    valid++;
    const r = sleepStartResult(o);
    if (r.win) {
      first[code >> 3] |= 1 << (code & 7);
      firstWins++;
    }
    if (r.plies <= quickPlies(n)) {
      quick[code >> 3] |= 1 << (code & 7);
      quickN++;
    }
    if (sleepMemoSize() > 14_000_000) clearSleepMemo();
  }
  console.log(`n=${n}: ${valid} partenze valide, chi inizia vince ${((100 * firstWins) / valid).toFixed(1)}%, decise in ≤ ${quickPlies(n)} mezzi turni: ${quickN} (${((100 * quickN) / valid).toFixed(1)}%)`);
  out.push(`  ${n}: { first: '${toB64(first)}', quick: '${toB64(quick)}' },`);
  clearSleepMemo();
}
writeFileSync(
  new URL('../src/domain/interlock/startClassesSleep.ts', import.meta.url),
  `/** GENERATO da scripts/genStartsSleep.ts: non modificare a mano. Come startClasses.ts ma per le regole di Sonno, Rabbia e Inseguimento. Per ogni altezza, due insiemi di bit indicizzati dal totem (somma di o[i]·6^i). */
export const quickPliesSleep = (blocks: number): number => Math.floor(1.5 * blocks);
/** first: chi inizia vince (con la prima mossa di un solo scatto); quick: la partita è decisa in pochi mezzi turni. */
export const START_CLASSES_SLEEP: Record<number, { first: string; quick: string }> = {
${out.join('\n')}
};
`,
);
