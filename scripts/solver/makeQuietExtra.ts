/**
 * Scrive `src/domain/interlock/voloQuietExtra.ts` dalle uscite di `quietExtra` (righe «V blocco bit…» e «M blocco c k a b»): la tabella
 * della Luna sola (famiglia 0) in forma compatta e le mosse vincenti delle famiglie 0, 1 e 2. I valori delle famiglie 1 e 2 devono
 * coincidere con `voloQuietFxTables.ts` e `voloQuietBirdTables.ts` (controllo).
 * Uso: npx tsx scripts/solver/makeQuietExtra.ts <cartella con i file n<teste>_f<famiglia>_<primo blocco>.txt>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { quietBirdBlocks, quietFxBlocks, quietLunaBlocks } from '../../src/domain/interlock/voloQuiet';
import { QUIET_BIRD_TABLES } from '../../src/domain/interlock/voloQuietBirdTables';
import { QUIET_FX_TABLES } from '../../src/domain/interlock/voloQuietFxTables';

const dir = process.argv[2];
const FAMS = ['luna', 'fx', 'bird'] as const;
const lunaOut: string[] = [];
const movesOut: Record<string, string[]> = { luna: [], fx: [], bird: [] };
let note = '';
for (const n of [4, 5, 6]) {
  const len = 6 ** n;
  for (let fam = 0; fam < 3; fam++) {
    const files = readdirSync(dir).filter((f) => f.startsWith(`n${n}_f${fam}_`) && f.endsWith('.txt'));
    if (!files.length) continue;
    const total = [quietLunaBlocks, quietFxBlocks, quietBirdBlocks][fam](n).length;
    const vals = new Map<number, string>();
    const moves: [number, number][] = [];
    for (const f of files)
      for (const l of readFileSync(join(dir, f), 'utf8').split('\n').filter(Boolean)) {
        const p = l.split(' ');
        if (p[0] === 'V') vals.set(Number(p[1]), p[2]);
        else {
          const [block, c, k, a, b] = p.slice(1).map(Number);
          moves.push([block * len + c, k * 64 + a * 8 + b]);
        }
      }
    if (vals.size !== total) throw new Error(`n=${n} famiglia ${fam}: ${vals.size} blocchi su ${total}`);
    if (fam > 0) {
      const ref = Buffer.from((fam === 1 ? QUIET_FX_TABLES : QUIET_BIRD_TABLES)[n], 'base64');
      let diff = 0;
      for (const [block, bits] of vals)
        for (let c = 0; c < len; c++) {
          const i = block * len + c;
          if (((ref[i >> 3] >> (i & 7)) & 1) !== (bits[c] === '1' ? 1 : 0)) diff++;
        }
      if (diff) throw new Error(`n=${n} famiglia ${fam}: ${diff} valori diversi dalla tabella esistente`);
    } else {
      const kinds = new Uint8Array(total);
      const mixed: string[] = [];
      for (let b = 0; b < total; b++) {
        const bits = vals.get(b)!;
        const ones = bits.split('1').length - 1;
        kinds[b] = ones === 0 ? 0 : ones === len - 1 && bits[0] === '0' ? 1 : 2;
        if (kinds[b] === 2) mixed.push(bits);
      }
      const packed = new Uint8Array(Math.ceil((mixed.length * len) / 8));
      mixed.forEach((bits, m) => {
        for (let c = 0; c < len; c++) if (bits[c] === '1') { const i = m * len + c; packed[i >> 3] |= 1 << (i & 7); }
      });
      lunaOut.push(`  ${n}: '${Buffer.concat([kinds, packed]).toString('base64')}',`);
      note += ` Luna sola ${n} teste: ${mixed.length} blocchi misti su ${total}.`;
    }
    moves.sort((x, y) => x[0] - y[0]);
    const buf = Buffer.alloc(moves.length * 6);
    moves.forEach(([key, m], i) => {
      buf.writeUInt32LE(key, i * 4);
      buf.writeUInt16LE(m, moves.length * 4 + i * 2);
    });
    movesOut[FAMS[fam]].push(`    ${n}: '${buf.toString('base64')}',`);
    note += ` Mosse ${FAMS[fam]} ${n} teste: ${moves.length}.`;
  }
}
writeFileSync('src/domain/interlock/voloQuietExtra.ts', `/**
 * Generato da \`scripts/solver/makeQuietExtra.ts\`: non modificare a mano. Calcolato col motore della valutazione del 08/12/2026
 * (\`scripts/solver/quietExtra.cpp\`, 09/12/2026).
 * - \`QUIET_LUNA_TABLES\`: valore esatto delle posizioni della Luna sola (o terza Luna) con gli uccelli volati o una figura fissata, blocchi di
 *   \`quietLunaBlocks\`: un byte per blocco (0 tutte perse, 1 tutte vinte tranne c = 0, 2 miste), poi 6^n bit per ogni blocco misto.
 * - \`QUIET_EXTRA_MOVES\`: mossa vincente (Magia o volo) delle posizioni vinte in cui nessuna rotazione vince, per famiglia: N indici
 *   blocco · 6^n + c crescenti (Uint32 little-endian), poi N mosse tipo · 64 + a · 8 + b (Uint16).
 *${note}
 */
export const QUIET_LUNA_TABLES: Record<number, string> = {
${lunaOut.join('\n')}
};

export const QUIET_EXTRA_MOVES: Record<'luna' | 'fx' | 'bird', Record<number, string>> = {
${FAMS.map((f) => `  ${f}: {\n${movesOut[f].join('\n')}\n  },`).join('\n')}
};
`);
console.log(note.trim());
