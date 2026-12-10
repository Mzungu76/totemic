/**
 * Scrive `src/domain/interlock/voloQuietBirdTables.ts` dalle uscite di `quietBirdTable` (righe «birds fx tM tO bit…», 6^n bit per riga), con i
 * blocchi nell'ordine di `quietBirdBlocks` (`voloQuiet.ts`): lo stesso del programma C++.
 * Uso: npx tsx scripts/solver/makeQuietBirdTables.ts <tabella4> [tabella5] [tabella6]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { quietBirdBlocks } from '../../src/domain/interlock/voloQuiet';

const out: string[] = [];
for (const file of process.argv.slice(2)) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map((l) => l.split(' '));
  const len = rows[0][4].length;
  const n = Math.round(Math.log(len) / Math.log(6));
  const order = quietBirdBlocks(n);
  const bytes = new Uint8Array(Math.ceil((order.length * len) / 8));
  const seen = new Set<number>();
  for (const [bd, fx, a, b, bits] of rows) {
    const block = order.findIndex((x) => x.birds === Number(bd) && x.fx === Number(fx) && x.tM === Number(a) && x.tO === Number(b));
    if (block < 0) throw new Error(`${file}: blocco ${bd} ${fx} ${a} ${b} sconosciuto`);
    seen.add(block);
    for (let c = 0; c < len; c++) if (bits[c] === '1') { const i = block * len + c; bytes[i >> 3] |= 1 << (i & 7); }
  }
  if (seen.size !== order.length) throw new Error(`${file}: ${seen.size} blocchi su ${order.length}`);
  out.push(`  ${n}: '${Buffer.from(bytes).toString('base64')}',`);
}
writeFileSync('src/domain/interlock/voloQuietBirdTables.ts', `/**
 * Generato da \`scripts/solver/makeQuietBirdTables.ts\`: non modificare a mano. Valore esatto delle posizioni quiete della prima Luna della
 * Tre Lune con gli uccelli già volati (nessuno che dorme o è arrabbiato; nessuna Magia usata o una), calcolato col motore della valutazione
 * del 08/12/2026 (\`scripts/solver/quietBirdTable.cpp\`, 09/12/2026). Per ogni altezza un blocco di 6^n bit (indice Σ o[i]·6^i, 1 = chi
 * muove vince) per ogni voce di \`quietBirdBlocks\`.
 */
export const QUIET_BIRD_TABLES: Record<number, string> = {
${out.join('\n')}
};
`);
