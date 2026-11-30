/**
 * Tabelle delle partenze equilibrate per le varianti senza effetti «Caccia» e «Bis» (da totem casuale, prima mossa di un solo scatto):
 * per ogni altezza e ogni totem valido, chi inizia vince con gioco perfetto? Serve a scegliere partenze equilibrate senza calcolare nulla al volo.
 * Si rigenera con: npx tsx scripts/genStartsVariants.ts  (un test ne controlla un campione).
 */
import { writeFileSync } from 'node:fs';
import { isValidStart, type Rules } from '../src/domain/interlock/model';
import { variantStartWins } from '../src/domain/interlock/caosBot';

const toB64 = (bits: Uint8Array) => Buffer.from(bits).toString('base64');
const lines: string[] = [];
for (const rules of ['caccia', 'bis', 'bisobb'] as Rules[]) {
  lines.push(`  ${rules}: {`);
  for (const n of [4, 5, 6]) {
    const size = 6 ** n;
    const first = new Uint8Array(Math.ceil(size / 8));
    let valid = 0, firstWins = 0;
    for (let code = 0; code < size; code++) {
      const o: number[] = [];
      let c = code;
      for (let i = 0; i < n; i++) { o.push(c % 6); c = Math.floor(c / 6); }
      if (!isValidStart(o)) continue;
      valid++;
      if (variantStartWins(o, rules)) { first[code >> 3] |= 1 << (code & 7); firstWins++; }
    }
    console.log(`${rules} n=${n}: ${valid} partenze valide, chi inizia vince ${((100 * firstWins) / valid).toFixed(1)}%`);
    lines.push(`    ${n}: '${toB64(first)}',`);
  }
  lines.push('  },');
}
writeFileSync('src/domain/interlock/startClassesVariants.ts', `/** GENERATO da scripts/genStartsVariants.ts: non modificare a mano. Per ogni variante e altezza, un insieme di bit indicizzato dal totem (somma di o[i]·6^i): chi inizia vince con gioco perfetto (prima mossa di un solo scatto). */
import type { Rules } from './model';

export const START_FIRST_VARIANT: Record<Rules, Record<number, string>> = {
${lines.join('\n')}
};
`);
