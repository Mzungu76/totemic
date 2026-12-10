/**
 * Scrive `src/domain/interlock/voloOpeningTables.ts` dalle uscite di `closingTable` (righe «tM tO bit…», esito della Luna) e, se c'è, di
 * `closingMatch` (righe «ctx A tM tO bit…», esito della Tre Lune nella prima e nella seconda Luna).
 * Blocchi di 5^n bit, per altezza: 0–15 Luna (tM·4 + tO); 16 prima Luna (Magie 3 e 3); 17–48 seconda Luna (17 + A·16 + tM·4 + tO).
 * Uso: npx tsx scripts/solver/makeOpeningTables.ts <luna4> <match4> <luna5> <match5> <luna6> [match6]   (un file mancante: «-»)
 */
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const rows = (f: string) => readFileSync(f, 'utf8').trim().split('\n').map((l) => l.split(' '));
const out: string[] = [];
for (let k = 0; k < args.length; k += 2) {
  const luna = rows(args[k]);
  const match = args[k + 1] && args[k + 1] !== '-' ? rows(args[k + 1]) : [];
  const len = luna[0][2].length;
  const n = Math.round(Math.log(len) / Math.log(5));
  const blocks = match.length ? 49 : 16;
  const bytes = new Uint8Array(Math.ceil((blocks * len) / 8));
  const seen = new Set<number>();
  const put = (block: number, bits: string) => {
    if (bits.length !== len) throw new Error(`blocco ${block}: lunghezza ${bits.length}`);
    seen.add(block);
    for (let c = 0; c < len; c++) if (bits[c] === '1') { const i = block * len + c; bytes[i >> 3] |= 1 << (i & 7); }
  };
  for (const [a, b, bits] of luna) put(Number(a) * 4 + Number(b), bits);
  for (const [ctx, A, a, b, bits] of match) put(ctx === '1' ? 16 : 17 + Number(A) * 16 + Number(a) * 4 + Number(b), bits);
  if (seen.size !== blocks) throw new Error(`${n} teste: ${seen.size} blocchi su ${blocks}`);
  out.push(`  ${n}: '${Buffer.from(bytes).toString('base64')}',`);
}
writeFileSync('src/domain/interlock/voloOpeningTables.ts', `/**
 * Generato da \`scripts/solver/makeOpeningTables.ts\`: non modificare a mano. Totem che chiudono l'apertura del Volo (ogni testa su 1..5
 * scatti), calcolati col motore esatto della valutazione del 08/12/2026 (\`scripts/solver/closingTable.cpp\`, \`closingMatch.cpp\`).
 * Per ogni altezza, blocchi di 5^n bit (1 = chi muove dopo la chiusura vince): 0–15 la Luna (Magie di chi muove dopo la chiusura × 4 + di
 * chi l'ha chiusa); 16 la Tre Lune nella prima Luna; 17–48 la Tre Lune nella seconda (17 + 16 se chi muove dopo la chiusura è in vantaggio
 * + Magie come sopra). Senza i blocchi della Tre Lune (stringa più corta) vale solo la Luna.
 */
export const CLOSING_TABLES: Record<number, string> = {
${out.join('\n')}
};
`);
