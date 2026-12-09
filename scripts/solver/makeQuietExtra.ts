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
const top = (n: number) => (1 << (n - 1)) | (1 << (n - 2));
const lunaOut: string[] = [];
const movesOut: Record<string, string[]> = { fx: [], bird: [] };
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
      // un byte per blocco: 0 tutte perse, 1 tutte vinte (tranne c = 0), 2 bit, 3 perse tranne le eccezioni, 4 vinte tranne le eccezioni,
      // 5 non incluso; poi per i blocchi 2 i 6^n bit, per i blocchi 3 e 4 il numero di eccezioni e le eccezioni (Uint16, crescenti)
      const kinds = new Uint8Array(total);
      const body: Buffer[] = [];
      let skipped = 0;
      for (let b = 0; b < total; b++) {
        const bits = vals.get(b)!;
        const bl = quietLunaBlocks(n)[b];
        const ones = bits.split('1').length - 1;
        if (ones === 0) { kinds[b] = 0; continue; }
        if (ones === len - 1 && bits[0] === '0') { kinds[b] = 1; continue; }
        // a 6 teste, uccelli volati e una figura fissata con Magie in numero pari: troppi blocchi misti (665 KB compressi), esclusi
        if (n === 6 && bl.fx && bl.birds !== top(n) && (bl.tM + bl.tO) % 2 === 0) { kinds[b] = 5; skipped++; continue; }
        const lose: number[] = [], win: number[] = [];
        for (let c = 1; c < len; c++) (bits[c] === '1' ? win : lose).push(c);
        const exc = win.length <= lose.length ? win : lose;
        if (exc.length * 2 + 2 < len / 8) {
          kinds[b] = exc === win ? 3 : 4;
          const buf = Buffer.alloc(2 + exc.length * 2);
          buf.writeUInt16LE(exc.length, 0);
          exc.forEach((c, i) => buf.writeUInt16LE(c, 2 + i * 2));
          body.push(buf);
        } else {
          kinds[b] = 2;
          const buf = Buffer.alloc(len / 8);
          for (let c = 0; c < len; c++) if (bits[c] === '1') buf[c >> 3] |= 1 << (c & 7);
          body.push(buf);
        }
      }
      lunaOut.push(`  ${n}: '${Buffer.concat([Buffer.from(kinds), ...body]).toString('base64')}',`);
      note += ` Luna sola ${n} teste: ${total} blocchi${skipped ? `, ${skipped} esclusi` : ''}.`;
      continue; // le mosse della Luna sola non servono: con i valori il calcolo esatto le trova subito
    }
    moves.sort((x, y) => x[0] - y[0]);
    // N (Uint32), poi le differenze tra indici successivi (varint), poi N mosse (tipo − 2) · 64 + a · 8 + b
    const deltas: number[] = [];
    let prev = 0;
    for (const [key] of moves) {
      let d = key - prev;
      prev = key;
      while (d >= 128) { deltas.push((d & 127) | 128); d = Math.floor(d / 128); }
      deltas.push(d);
    }
    const head = Buffer.alloc(4);
    head.writeUInt32LE(moves.length, 0);
    const buf = Buffer.concat([head, Buffer.from(deltas), Buffer.from(moves.map(([, m]) => m - 128))]);
    movesOut[FAMS[fam]].push(`    ${n}: '${buf.toString('base64')}',`);
    note += ` Mosse ${FAMS[fam]} ${n} teste: ${moves.length}.`;
  }
}
writeFileSync('src/domain/interlock/voloQuietExtra.ts', `/**
 * Generato da \`scripts/solver/makeQuietExtra.ts\`: non modificare a mano. Calcolato col motore della valutazione del 08/12/2026
 * (\`scripts/solver/quietExtra.cpp\`, 09/12/2026).
 * - \`QUIET_LUNA_TABLES\`: valore esatto delle posizioni della Luna sola (o terza Luna) con gli uccelli volati o una figura fissata, blocchi di
 *   \`quietLunaBlocks\`: un byte per blocco (0 tutte perse, 1 tutte vinte tranne c = 0, 2 bit, 3 perse tranne le eccezioni, 4 vinte tranne
 *   le eccezioni, 5 non incluso), poi per ogni blocco 2 i 6^n bit e per ogni blocco 3 o 4 il numero di eccezioni e le eccezioni (Uint16).
 * - \`QUIET_EXTRA_MOVES\`: mossa vincente (Magia o volo) delle posizioni vinte in cui nessuna rotazione vince (prima Luna della Tre Lune,
 *   figure fissate e uccelli volati): N (Uint32 little-endian), N differenze tra indici blocco · 6^n + c successivi (varint), N mosse
 *   (tipo − 2) · 64 + a · 8 + b.
 *${note}
 */
export const QUIET_LUNA_TABLES: Record<number, string> = {
${lunaOut.join('\n')}
};

export const QUIET_EXTRA_MOVES: Record<'fx' | 'bird', Record<number, string>> = {
${(['fx', 'bird'] as const).map((f) => `  ${f}: {\n${movesOut[f].join('\n')}\n  },`).join('\n')}
};
`);
console.log(note.trim());
