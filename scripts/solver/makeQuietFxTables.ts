/**
 * Scrive `src/domain/interlock/voloQuietFxTables.ts` dalle uscite di `quietFxTable` (righe «fx tM tO bit…», 6^n bit per riga), con i
 * blocchi nell'ordine di `quietFxBlocks` (`voloQuiet.ts`): lo stesso del programma C++.
 * Uso: npx tsx scripts/solver/makeQuietFxTables.ts <tabella4> [tabella5] [tabella6]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { quietFxBlocks } from '../../src/domain/interlock/voloQuiet';

const out: string[] = [];
for (const file of process.argv.slice(2)) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map((l) => l.split(' '));
  const len = rows[0][3].length;
  const n = Math.round(Math.log(len) / Math.log(6));
  const order = quietFxBlocks(n);
  const bytes = new Uint8Array(Math.ceil((order.length * len) / 8));
  const seen = new Set<number>();
  for (const [fx, a, b, bits] of rows) {
    const block = order.findIndex((x) => x.fx === Number(fx) && x.tM === Number(a) && x.tO === Number(b));
    if (block < 0) throw new Error(`${file}: blocco ${fx} ${a} ${b} sconosciuto`);
    seen.add(block);
    for (let c = 0; c < len; c++) if (bits[c] === '1') { const i = block * len + c; bytes[i >> 3] |= 1 << (i & 7); }
  }
  if (seen.size !== order.length) throw new Error(`${file}: ${seen.size} blocchi su ${order.length}`);
  out.push(`  ${n}: '${Buffer.from(bytes).toString('base64')}',`);
}
writeFileSync('src/domain/interlock/voloQuietFxTables.ts', `/**
 * Generato da \`scripts/solver/makeQuietFxTables.ts\`: non modificare a mano. Valore esatto delle posizioni quiete della prima Luna della
 * Tre Lune dopo una o due Magie (uccelli al posto di partenza, nessuno che dorme o è arrabbiato, Magie in mano = 6 meno quelle usate),
 * calcolato col motore della valutazione del 08/12/2026 (\`scripts/solver/quietFxTable.cpp\`, 09/12/2026). Per ogni altezza un blocco di
 * 6^n bit (indice Σ o[i]·6^i, 1 = chi muove vince) per ogni voce di \`quietFxBlocks\`.
 */
export const QUIET_FX_TABLES: Record<number, string> = {
${out.join('\n')}
};
`);
