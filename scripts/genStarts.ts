/**
 * Classi dei totem di partenza: per ogni altezza e ogni totem valido, chi inizia vince con gioco perfetto (con la prima mossa di un solo
 * scatto) e se la partita è «già decisa» in pochi mezzi turni. Serve a scegliere partenze equilibrate senza calcolare nulla al volo
 * (nemmeno sul server). Si rigenera con: npx tsx scripts/genStarts.ts  (e un test controlla che il file sia aggiornato).
 */
import { writeFileSync } from 'node:fs';
import { isFinished, isValidStart, movesFor, solve, turnGroup } from '../src/domain/interlock/model';

/** Una partita decisa in al più questi mezzi turni (1,5 per blocco: 9 con sei blocchi) sembra già finita fin dall'inizio. */
export const quickPlies = (blocks: number): number => Math.floor(1.5 * blocks);

function startPlies(o: readonly number[]): { win: boolean; plies: number } {
  let bestWin = Infinity;
  let worstLoss = 0;
  for (const m of movesFor({ o: [...o], turn: 0 })) {
    const n = turnGroup(o, m);
    if (isFinished(n)) return { win: true, plies: 1 };
    const r = solve(n);
    if (!r.win) bestWin = Math.min(bestWin, r.plies + 1);
    else worstLoss = Math.max(worstLoss, r.plies + 1);
  }
  return bestWin < Infinity ? { win: true, plies: bestWin } : { win: false, plies: worstLoss };
}

const toB64 = (bits: Uint8Array) => Buffer.from(bits).toString('base64');
const out: string[] = [];
for (const n of [3, 4, 5, 6]) {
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
    const r = startPlies(o);
    if (r.win) {
      first[code >> 3] |= 1 << (code & 7);
      firstWins++;
    }
    if (r.plies <= quickPlies(n)) {
      quick[code >> 3] |= 1 << (code & 7);
      quickN++;
    }
  }
  console.log(`n=${n}: ${valid} partenze valide, chi inizia vince ${((100 * firstWins) / valid).toFixed(1)}%, decise in ≤ ${quickPlies(n)} mezzi turni: ${quickN} (${((100 * quickN) / valid).toFixed(1)}%)`);
  out.push(`  ${n}: { first: '${toB64(first)}', quick: '${toB64(quick)}' },`);
}
writeFileSync(
  new URL('../src/domain/interlock/startClasses.ts', import.meta.url),
  `/** GENERATO da scripts/genStarts.ts: non modificare a mano. Per ogni altezza, due insiemi di bit indicizzati dal totem (somma di o[i]·6^i). */
export const quickPlies = (blocks: number): number => Math.floor(1.5 * blocks);
/** first: chi inizia vince (con la prima mossa di un solo scatto); quick: la partita è decisa in pochi mezzi turni. */
export const START_CLASSES: Record<number, { first: string; quick: string }> = {
${out.join('\n')}
};
`,
);
