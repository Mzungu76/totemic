/**
 * Scrive `src/domain/interlock/voloQuietTables.ts` dalle uscite di `quietTable` (righe «ctx A tM tO bit…», 6^n bit per riga).
 * Blocchi per altezza: 0–15 Luna (tM·4 + tO); 16 prima Luna; 17–48 seconda Luna (17 + A·16 + tM·4 + tO), come le tabelle dell'apertura.
 * Uso: npx tsx scripts/solver/makeQuietTables.ts <tabella4> [tabella5] [tabella6]
 */
import { readFileSync, writeFileSync } from 'node:fs';

const out: string[] = [];
for (const file of process.argv.slice(2)) {
  const rows = readFileSync(file, 'utf8').trim().split('\n').map((l) => l.split(' '));
  const len = rows[0][4].length;
  const n = Math.round(Math.log(len) / Math.log(6));
  const bytes = new Uint8Array(Math.ceil((49 * len) / 8));
  const seen = new Set<number>();
  for (const [ctx, A, a, b, bits] of rows) {
    const block = ctx === '0' ? Number(a) * 4 + Number(b) : ctx === '1' ? 16 : 17 + Number(A) * 16 + Number(a) * 4 + Number(b);
    seen.add(block);
    for (let c = 0; c < len; c++) if (bits[c] === '1') { const i = block * len + c; bytes[i >> 3] |= 1 << (i & 7); }
  }
  if (seen.size !== 49) throw new Error(`${file}: ${seen.size} blocchi su 49`);
  out.push(`  ${n}: '${Buffer.from(bytes).toString('base64')}',`);
}
writeFileSync('src/domain/interlock/voloQuietTables.ts', `/**
 * Generato da \`scripts/solver/makeQuietTables.ts\`: non modificare a mano. Valore esatto delle posizioni «quiete» del Volo (dopo
 * l'apertura, nessuna Magia ricevuta in questa Luna, uccelli al posto di partenza, nessuno che dorme o è arrabbiato), calcolato col motore
 * della valutazione del 08/12/2026 (\`scripts/solver/quietTable.cpp\`). Per ogni altezza 49 blocchi di 6^n bit (indice Σ o[i]·6^i, 1 = chi
 * muove vince): 0–15 la Luna (Magie di chi muove × 4 + dell'altro); 16 la Tre Lune nella prima Luna; 17–48 nella seconda (17 + 16 se chi
 * muove è in vantaggio + Magie come sopra).
 */
export const QUIET_TABLES: Record<number, string> = {
${out.join('\n')}
};
`);
